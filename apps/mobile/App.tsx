import React, { useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { createSeedBundle, DocScannerStore } from '@docscanner/shared';
import { themeTokens } from './src/theme/tokens';

export type MobileScreenId =
  | 'S01' | 'S02' | 'S03' | 'S04' | 'S05' | 'S06' | 'S07' | 'S08' | 'S09'
  | 'S10' | 'S11' | 'S12' | 'S13' | 'S14' | 'S15' | 'S16' | 'S17' | 'S18'
  | 'S19' | 'S20' | 'S21' | 'S22' | 'S23' | 'S24' | 'S25';

const store = new DocScannerStore(createSeedBundle());

const SCREEN_TITLES: Record<MobileScreenId, string> = {
  S01: 'App Lock',
  S02: 'Sign In / Offline Mode',
  S03: 'Home',
  S04: 'Files & Folders',
  S05: 'Smart Search & Tags',
  S06: 'Shared With Me',
  S07: 'Tools Hub',
  S08: 'Me & Settings',
  S09: 'Recycle Bin',
  S10: 'Camera Capture',
  S11: 'ID Card & Passport',
  S12: 'Book Dual-Page',
  S13: 'Import Queue',
  S14: 'Crop & Perspective',
  S15: 'Enhance & Filters',
  S16: 'Document Detail',
  S17: 'Page Detail',
  S18: 'OCR & Word Export',
  S19: 'Markup & Watermarks',
  S20: 'E-Signature Studio',
  S21: 'Collage & Long Image',
  S22: 'PDF Preview & Password',
  S23: 'PDF Tools Suite',
  S24: 'Share & Export',
  S25: 'AI Utilities Hub',
};

/** Clean-room Android mobile root implementing navigation across S01–S25 backed by @docscanner/shared. */
export default function App() {
  const [screen, setScreen] = useState<MobileScreenId>('S03');
  const [query, setQuery] = useState('');
  const [selectedDocId, setSelectedDocId] = useState<string>(store.getSnapshot().documents[0]?.id ?? '');
  const snapshot = store.getSnapshot();
  const docs = store.listDocuments({ trashed: screen === 'S09', query });
  const c = themeTokens.color;

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: c.bg }]}>
      <View style={[styles.header, { borderBottomColor: c.border }]}>
        <Text style={[styles.headerTitle, { color: c.text }]}>{SCREEN_TITLES[screen]}</Text>
        <Pressable
          onPress={() => setScreen('S10')}
          style={[styles.primaryBtn, { backgroundColor: c.accent }]}
          accessibilityRole="button"
          accessibilityLabel="Open camera scanner"
        >
          <Text style={{ color: c['on-accent'], fontWeight: '600', fontSize: 13 }}>Scan</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search documents, tags, or OCR text..."
          placeholderTextColor={c['text-muted']}
          style={[styles.input, { borderColor: c['border-input'], color: c.text, backgroundColor: c.bg }]}
        />

        <Text style={[styles.sectionLabel, { color: c['text-muted'] }]}>
          Android Screens ({Object.keys(SCREEN_TITLES).length} mapped · Free & Unlimited)
        </Text>

        <View style={styles.chipWrap}>
          {(Object.keys(SCREEN_TITLES) as MobileScreenId[]).map((sid) => {
            const active = sid === screen;
            return (
              <Pressable
                key={sid}
                onPress={() => setScreen(sid)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? c['accent-soft'] : c.surface,
                    borderColor: active ? c.accent : c.border,
                  },
                ]}
              >
                <Text style={{ color: active ? c['accent-text'] : c['text-muted'], fontSize: 12, fontWeight: '600' }}>
                  {sid}: {SCREEN_TITLES[sid]}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { color: c['text-muted'] }]}>
          Documents ({docs.length}) · Active: {selectedDocId}
        </Text>

        {docs.map((doc) => (
          <Pressable
            key={doc.id}
            onPress={() => {
              setSelectedDocId(doc.id);
              setScreen('S16');
            }}
            style={[styles.card, { backgroundColor: c['surface-elevated'], borderColor: c.border }]}
          >
            <Text style={{ color: c.text, fontWeight: '600', fontSize: 14 }}>{doc.title}</Text>
            <Text style={{ color: c['text-muted'], fontSize: 12, marginTop: 4 }}>
              {doc.page_count} pages · {doc.sync_status} · {doc.is_password_protected ? 'Protected' : 'Open'}
            </Text>
          </Pressable>
        ))}

        <Text style={{ color: c['text-muted'], fontSize: 12, marginTop: 8 }}>
          Active Storage: {(snapshot.user.storage_used_bytes / 1024 / 1024).toFixed(2)} MB · Zero watermarks or quotas.
        </Text>
      </ScrollView>

      <View style={[styles.bottomBar, { borderTopColor: c.border, backgroundColor: c['surface-elevated'] }]}>
        {(['S03', 'S04', 'S10', 'S07', 'S08'] as MobileScreenId[]).map((tab) => (
          <Pressable key={tab} onPress={() => setScreen(tab)} style={styles.bottomItem}>
            <Text style={{ color: screen === tab ? c['accent-text'] : c['text-muted'], fontSize: 12, fontWeight: '600' }}>
              {tab === 'S03' ? 'Home' : tab === 'S04' ? 'Files' : tab === 'S10' ? 'Scan' : tab === 'S07' ? 'Tools' : 'Me'}
            </Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    height: themeTokens.layout.headerHeight,
    paddingHorizontal: themeTokens.space[4],
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: { fontSize: themeTokens.type.base.size, fontWeight: '700' },
  primaryBtn: { paddingHorizontal: themeTokens.space[3], paddingVertical: themeTokens.space[2], borderRadius: themeTokens.radius.md },
  body: { padding: themeTokens.space[4], gap: themeTokens.space[3] },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: themeTokens.radius.md,
    paddingHorizontal: themeTokens.space[3],
    fontSize: themeTokens.type.sm.size,
  },
  sectionLabel: { fontSize: themeTokens.type.xs.size, fontWeight: '600' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: themeTokens.space[1] },
  chip: { borderWidth: 1, borderRadius: themeTokens.radius.pill, paddingHorizontal: themeTokens.space[3], paddingVertical: themeTokens.space[1] },
  card: { borderWidth: 1, borderRadius: themeTokens.radius.md, padding: themeTokens.space[3] },
  bottomBar: {
    height: themeTokens.layout.mobileBottomNavHeight,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  bottomItem: { flex: 1, alignItems: 'center', justifyContent: 'center', height: '100%' },
});
