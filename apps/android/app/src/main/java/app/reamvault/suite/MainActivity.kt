package app.reamvault.suite

import android.Manifest
import android.annotation.SuppressLint
import android.app.DownloadManager
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.net.http.SslCertificate
import android.net.http.SslError
import android.os.Build
import android.os.Bundle
import android.os.Environment
import android.print.PrintAttributes
import android.print.PrintManager
import android.provider.MediaStore
import android.text.InputType
import android.util.Base64
import android.view.Menu
import android.view.MenuItem
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.SslErrorHandler
import android.webkit.URLUtil
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import com.google.android.material.appbar.MaterialToolbar
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var progressBar: ProgressBar
    private lateinit var offlinePanel: LinearLayout
    private lateinit var offlineHint: TextView

    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private var cameraOutputUri: Uri? = null
    private var pendingAcceptTypes: Array<String> = arrayOf("*/*")

    private val prefs by lazy { getSharedPreferences("reamvault_prefs", Context.MODE_PRIVATE) }

    private val fileChooserLauncher =
        registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { result ->
            val cb = filePathCallback
            filePathCallback = null
            if (cb == null) return@registerForActivityResult

            if (result.resultCode == RESULT_OK) {
                val clipData = result.data?.clipData
                val dataUri = result.data?.data
                val uris: Array<Uri>? = when {
                    clipData != null && clipData.itemCount > 0 ->
                        Array(clipData.itemCount) { idx -> clipData.getItemAt(idx).uri }
                    dataUri != null -> arrayOf(dataUri)
                    cameraOutputUri != null -> arrayOf(cameraOutputUri!!)
                    else -> null
                }
                cb.onReceiveValue(uris)
            } else {
                cb.onReceiveValue(null)
            }
            cameraOutputUri = null
        }

    private val cameraPermissionLauncher =
        registerForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
            launchFileOrCameraChooser(includeCamera = granted)
        }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        val toolbar = findViewById<MaterialToolbar>(R.id.toolbar)
        setSupportActionBar(toolbar)

        webView = findViewById(R.id.webView)
        progressBar = findViewById(R.id.progressBar)
        offlinePanel = findViewById(R.id.offlinePanel)
        offlineHint = findViewById(R.id.offlineHint)

        findViewById<Button>(R.id.retryButton).setOnClickListener {
            offlinePanel.visibility = View.GONE
            webView.loadUrl(getServerUrl())
        }
        findViewById<Button>(R.id.changeServerButton).setOnClickListener {
            showServerDialog()
        }

        CookieManager.getInstance().apply {
            setAcceptCookie(true)
            setAcceptThirdPartyCookies(webView, false)
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            allowFileAccess = false
            allowContentAccess = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            useWideViewPort = true
            loadWithOverviewMode = true
        }

        webView.addJavascriptInterface(ReamVaultJsBridge(), "ReamVaultAndroid")

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                progressBar.visibility = if (newProgress < 100) View.VISIBLE else View.GONE
                progressBar.progress = newProgress
            }

            override fun onShowFileChooser(
                webView: WebView?,
                callback: ValueCallback<Array<Uri>>,
                fileChooserParams: FileChooserParams
            ): Boolean {
                filePathCallback?.onReceiveValue(null)
                filePathCallback = callback
                pendingAcceptTypes = fileChooserParams.acceptTypes
                    .filter { it.isNotBlank() }
                    .ifEmpty { listOf("*/*") }
                    .toTypedArray()

                val wantsImage = pendingAcceptTypes.any { it.startsWith("image/") || it == "*/*" }
                val hasCamera = ContextCompat.checkSelfPermission(
                    this@MainActivity,
                    Manifest.permission.CAMERA
                ) == PackageManager.PERMISSION_GRANTED

                if (wantsImage && !hasCamera) {
                    cameraPermissionLauncher.launch(Manifest.permission.CAMERA)
                } else {
                    launchFileOrCameraChooser(includeCamera = wantsImage && hasCamera)
                }
                return true
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                offlinePanel.visibility = View.GONE
                super.onPageStarted(view, url, favicon)
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                injectBlobDownloadHook()
            }

            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest): Boolean {
                val targetUri = request.url ?: return false
                val scheme = targetUri.scheme?.lowercase() ?: return false
                if (scheme != "http" && scheme != "https") {
                    openExternal(targetUri)
                    return true
                }
                val serverHost = Uri.parse(getServerUrl()).host
                if (serverHost != null && targetUri.host == serverHost) {
                    return false
                }
                openExternal(targetUri)
                return true
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest,
                error: WebResourceError
            ) {
                if (request.isForMainFrame) {
                    offlineHint.text = "${getString(R.string.offline_hint)}\n(${getServerUrl()})"
                    offlinePanel.visibility = View.VISIBLE
                }
            }

            override fun onReceivedSslError(
                view: WebView?,
                handler: SslErrorHandler,
                error: SslError
            ) {
                val errorHost = Uri.parse(error.url).host ?: ""
                val serverHost = Uri.parse(getServerUrl()).host ?: ""
                if (errorHost.isEmpty() || errorHost != serverHost) {
                    handler.cancel()
                    return
                }
                val sha256 = certSha256(error.certificate)
                val saved = prefs.getString("trusted_cert_$errorHost", null)
                if (sha256 != null && saved == sha256) {
                    handler.proceed()
                    return
                }
                AlertDialog.Builder(this@MainActivity)
                    .setTitle("Verify Self-Hosted Server Certificate")
                    .setMessage(
                        "Server $errorHost presented a self-signed certificate.\n\nSHA-256:\n${sha256 ?: "unknown"}\n\nTrust this certificate for $errorHost?"
                    )
                    .setPositiveButton("Trust Server") { _, _ ->
                        if (sha256 != null) {
                            prefs.edit().putString("trusted_cert_$errorHost", sha256).apply()
                        }
                        handler.proceed()
                    }
                    .setNegativeButton("Cancel") { _, _ -> handler.cancel() }
                    .setOnCancelListener { handler.cancel() }
                    .show()
            }
        }

        webView.setDownloadListener { url, userAgent, contentDisposition, mimetype, _ ->
            if (url.startsWith("blob:") || url.startsWith("data:")) {
                val name = URLUtil.guessFileName(url, contentDisposition, mimetype)
                fetchBlobFromJs(url, name, mimetype ?: "application/octet-stream")
                return@setDownloadListener
            }
            enqueueHttpDownload(url, userAgent, contentDisposition, mimetype)
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        webView.loadUrl(getServerUrl())
    }

    override fun onCreateOptionsMenu(menu: Menu): Boolean {
        menuInflater.inflate(R.menu.main_menu, menu)
        return true
    }

    override fun onOptionsItemSelected(item: MenuItem): Boolean {
        return when (item.itemId) {
            R.id.action_refresh -> {
                webView.reload()
                true
            }
            R.id.action_home -> {
                webView.loadUrl(getServerUrl())
                true
            }
            R.id.action_print -> {
                printCurrentWebView()
                true
            }
            R.id.action_server -> {
                showServerDialog()
                true
            }
            else -> super.onOptionsItemSelected(item)
        }
    }

    private fun getServerUrl(): String =
        prefs.getString("server_url", BuildConfig.DEFAULT_SERVER_URL)
            ?.takeIf { it.startsWith("https://") || it.startsWith("http://") }
            ?: BuildConfig.DEFAULT_SERVER_URL

    private fun showServerDialog() {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            setText(getServerUrl())
            setSelection(text.length)
        }
        AlertDialog.Builder(this)
            .setTitle("ReamVault Server URL")
            .setMessage("Enter your self-hosted VPS URL (e.g. https://146.103.45.20/app or https://vault.example.com/app):")
            .setView(input)
            .setPositiveButton("Connect") { _, _ ->
                val clean = input.text.toString().trim().removeSuffix("/")
                if (clean.startsWith("https://") || clean.startsWith("http://")) {
                    prefs.edit().putString("server_url", clean).apply()
                    offlinePanel.visibility = View.GONE
                    webView.loadUrl(clean)
                } else {
                    Toast.makeText(this, "Enter a valid http:// or https:// URL", Toast.LENGTH_SHORT).show()
                }
            }
            .setNeutralButton("Reset Default") { _, _ ->
                prefs.edit().remove("server_url").apply()
                offlinePanel.visibility = View.GONE
                webView.loadUrl(BuildConfig.DEFAULT_SERVER_URL)
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun printCurrentWebView() {
        val printManager = getSystemService(Context.PRINT_SERVICE) as? PrintManager ?: return
        val jobName = "ReamVault-${System.currentTimeMillis()}"
        val adapter = webView.createPrintDocumentAdapter(jobName)
        printManager.print(jobName, adapter, PrintAttributes.Builder().build())
    }

    private fun launchFileOrCameraChooser(includeCamera: Boolean) {
        val contentIntent = Intent(Intent.ACTION_GET_CONTENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
            putExtra(Intent.EXTRA_MIME_TYPES, pendingAcceptTypes)
            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true)
        }

        val extraIntents = mutableListOf<Intent>()
        if (includeCamera) {
            createCameraUri()?.let { uri ->
                cameraOutputUri = uri
                val camIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE).apply {
                    putExtra(MediaStore.EXTRA_OUTPUT, uri)
                    addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
                }
                extraIntents.add(camIntent)
            }
        }

        val chooser = Intent(Intent.ACTION_CHOOSER).apply {
            putExtra(Intent.EXTRA_INTENT, contentIntent)
            putExtra(Intent.EXTRA_TITLE, "Scan or Pick Document")
            if (extraIntents.isNotEmpty()) {
                putExtra(Intent.EXTRA_INITIAL_INTENTS, extraIntents.toTypedArray())
            }
        }

        try {
            fileChooserLauncher.launch(chooser)
        } catch (_: Exception) {
            filePathCallback?.onReceiveValue(null)
            filePathCallback = null
            cameraOutputUri = null
        }
    }

    private fun createCameraUri(): Uri? = try {
        val dir = File(cacheDir, "captures").apply { mkdirs() }
        val photoFile = File.createTempFile("scan_", ".jpg", dir)
        FileProvider.getUriForFile(this, "${BuildConfig.APPLICATION_ID}.fileprovider", photoFile)
    } catch (_: Exception) {
        null
    }

    private fun enqueueHttpDownload(
        url: String,
        userAgent: String,
        contentDisposition: String,
        mimetype: String?
    ) {
        try {
            val filename = URLUtil.guessFileName(url, contentDisposition, mimetype)
            val req = DownloadManager.Request(Uri.parse(url)).apply {
                setMimeType(mimetype)
                CookieManager.getInstance().getCookie(url)?.let { addRequestHeader("Cookie", it) }
                addRequestHeader("User-Agent", userAgent)
                setTitle(filename)
                setDescription("Downloading from ReamVault")
                setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, filename)
            }
            val dm = getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager
            dm.enqueue(req)
            Toast.makeText(this, "Downloading $filename...", Toast.LENGTH_SHORT).show()
        } catch (e: Exception) {
            Toast.makeText(this, "Download failed: ${e.message}", Toast.LENGTH_LONG).show()
        }
    }

    private fun injectBlobDownloadHook() {
        val js = """
            (function() {
              if (window.__rvAndroidHookInstalled) return;
              window.__rvAndroidHookInstalled = true;
              document.addEventListener('click', function(ev) {
                var a = ev.target && ev.target.closest ? ev.target.closest('a[download]') : null;
                if (!a) return;
                var href = a.getAttribute('href') || a.href || '';
                if (!href.startsWith('blob:') && !href.startsWith('data:')) return;
                ev.preventDefault();
                var fname = a.getAttribute('download') || ('reamvault-' + Date.now() + '.pdf');
                window.__rvFetchBlobToAndroid(href, fname, '');
              }, true);
              window.__rvFetchBlobToAndroid = function(url, filename, fallbackMime) {
                fetch(url).then(function(r) { return r.blob(); }).then(function(blob) {
                  var reader = new FileReader();
                  reader.onloadend = function() {
                    if (typeof reader.result === 'string' && window.ReamVaultAndroid) {
                      window.ReamVaultAndroid.saveDataUrl(filename || 'reamvault.bin', blob.type || fallbackMime || 'application/octet-stream', reader.result);
                    }
                  };
                  reader.readAsDataURL(blob);
                }).catch(function(){});
              };
            })();
        """.trimIndent()
        webView.evaluateJavascript(js, null)
    }

    private fun fetchBlobFromJs(url: String, filename: String, mimeType: String) {
        val safeUrl = org.json.JSONObject.quote(url)
        val safeName = org.json.JSONObject.quote(filename)
        val safeMime = org.json.JSONObject.quote(mimeType)
        webView.evaluateJavascript("window.__rvFetchBlobToAndroid && window.__rvFetchBlobToAndroid($safeUrl, $safeName, $safeMime);", null)
    }

    private fun openExternal(uri: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, uri))
        } catch (_: Exception) {
        }
    }

    private fun certSha256(cert: SslCertificate?): String? {
        cert ?: return null
        val encoded: ByteArray? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            cert.x509Certificate?.encoded
        } else {
            SslCertificate.saveState(cert).getByteArray("x509-certificate")
        }
        encoded ?: return null
        val digest = MessageDigest.getInstance("SHA-256").digest(encoded)
        return digest.joinToString(":") { "%02X".format(it) }
    }

    inner class ReamVaultJsBridge {
        @JavascriptInterface
        fun saveDataUrl(filename: String, mimeType: String, dataUrl: String) {
            runOnUiThread {
                try {
                    val comma = dataUrl.indexOf(',')
                    val rawBase64 = if (comma >= 0) dataUrl.substring(comma + 1) else dataUrl
                    val bytes = Base64.decode(rawBase64, Base64.DEFAULT)
                    val safeName = filename.replace(Regex("[^a-zA-Z0-9._-]"), "_").ifBlank { "reamvault-export.pdf" }

                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        val values = ContentValues().apply {
                            put(MediaStore.Downloads.DISPLAY_NAME, safeName)
                            put(MediaStore.Downloads.MIME_TYPE, mimeType)
                            put(MediaStore.Downloads.IS_PENDING, 1)
                        }
                        val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)
                            ?: throw IllegalStateException("Cannot allocate download file")
                        contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                        values.clear()
                        values.put(MediaStore.Downloads.IS_PENDING, 0)
                        contentResolver.update(uri, values, null, null)
                    } else {
                        @Suppress("DEPRECATION")
                        val downloadsDir = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS)
                        downloadsDir.mkdirs()
                        FileOutputStream(File(downloadsDir, safeName)).use { it.write(bytes) }
                    }
                    Toast.makeText(this@MainActivity, "Saved $safeName to Downloads", Toast.LENGTH_LONG).show()
                } catch (e: Exception) {
                    Toast.makeText(this@MainActivity, "Save failed: ${e.message}", Toast.LENGTH_LONG).show()
                }
            }
        }
    }
}
