import React, { useState } from 'react';
import { ClipboardPaste, AlertTriangle } from 'lucide-react';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { HeroSection } from './components/landing/HeroSection';
import { FeaturesSection } from './components/landing/FeaturesSection';
import { FaqSection } from './components/landing/FaqSection';
import { ProblemBanner } from './components/ui/ProblemBanner';
import { BatchDropzone } from './features/upload/BatchDropzone';
import { BatchControls } from './features/extraction/BatchControls';
import { ImagePreviewList } from './features/extraction/ImagePreviewList';
import { ResultModal } from './features/extraction/ResultModal';
import { useBatchProcessor } from './features/extraction/useBatchProcessor';
import { ModelSelectorModal } from './features/settings/ModelSelectorModal';
import { useSettings } from './features/settings/useSettings';
import { ExportModal } from './features/export/ExportModal';
import { useDocumentMeta } from './hooks/useDocumentMeta';
import { translations } from './i18n';
import { LanguageProvider, useTranslation } from './i18n/LanguageContext';

export const App: React.FC = () => {
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null);
  const [isModelModalOpen, setIsModelModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  const { settings, setLanguage, setDarkMode, updateSettings } = useSettings();
  useDocumentMeta(settings.language);

  const batch = useBatchProcessor({
    settings,
    onMissingApiKey: () => setIsModelModalOpen(true)
  });

  const handleUpdateSettings = (partial: Partial<typeof settings>) => {
    updateSettings(partial);
    batch.clearProblem();
  };

  const handleTryDemo = () => {
    void batch.enterDemo();
  };

  const activeT = translations[settings.language];
  const hasQueuedImages = batch.images.length > 0 && !batch.isDemo;
  const demoButtonLabel = hasQueuedImages ? activeT.tryDemoWithSamples : activeT.tryDemoNoKey;
  const demoHint = hasQueuedImages ? activeT.tryDemoReplacesQueueHint : undefined;
  const selectedImageForResult = batch.images.find((img) => img.id === selectedImageId) ?? null;

  return (
    <LanguageProvider language={settings.language}>
      <AppLayout
        settings={settings}
        onSelectLanguage={setLanguage}
        onToggleDarkMode={() => setDarkMode(!settings.darkMode)}
        onOpenModelModal={() => setIsModelModalOpen(true)}
        onOpenExportModal={() => setIsExportModalOpen(true)}
        onSelectImage={setSelectedImageId}
        onTryDemo={handleTryDemo}
        demoButtonLabel={demoButtonLabel}
        demoHint={demoHint}
        batch={batch}
      />

      <ResultModal
        image={selectedImageForResult}
        onClose={() => setSelectedImageId(null)}
        onUpdateText={batch.handleUpdateImageText}
      />

      <ModelSelectorModal
        settings={settings}
        isOpen={isModelModalOpen}
        onClose={() => setIsModelModalOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onTryDemo={handleTryDemo}
        demoButtonLabel={demoButtonLabel}
        demoHint={demoHint}
      />

      <ExportModal
        images={batch.images}
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </LanguageProvider>
  );
};

interface AppLayoutProps {
  settings: ReturnType<typeof useSettings>['settings'];
  onSelectLanguage: ReturnType<typeof useSettings>['setLanguage'];
  onToggleDarkMode: () => void;
  onOpenModelModal: () => void;
  onOpenExportModal: () => void;
  onSelectImage: (id: string) => void;
  onTryDemo: () => void;
  demoButtonLabel: string;
  demoHint?: string;
  batch: ReturnType<typeof useBatchProcessor>;
}

const AppLayout: React.FC<AppLayoutProps> = ({
  settings,
  onSelectLanguage,
  onToggleDarkMode,
  onOpenModelModal,
  onOpenExportModal,
  onSelectImage,
  onTryDemo,
  demoButtonLabel,
  demoHint,
  batch
}) => {
  const { t } = useTranslation();

  return (
    <div
      id="top"
      className="min-h-screen flex flex-col bg-[#FAFAFC] dark:bg-[#070A11] text-slate-900 dark:text-slate-100 transition-colors"
    >
      <a
        href="#studio"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-sky-600 focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        {t.skipToWorkspace}
      </a>

      <Header
        settings={settings}
        onSelectLanguage={onSelectLanguage}
        onToggleDarkMode={onToggleDarkMode}
        onOpenModelModal={onOpenModelModal}
      />

      <main className="flex-1 w-full">
        <HeroSection
          onLaunchWorkspace={() => {
            document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <section id="studio" className="scroll-mt-20 py-4 sm:py-8">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="rounded-3xl bg-white/90 dark:bg-[#0B101B]/80 border border-slate-200/80 dark:border-slate-800/70 backdrop-blur-xl p-5 sm:p-8 shadow-sm dark:shadow-[0_24px_60px_-20px_rgba(14,165,233,0.12)] space-y-6">
              <div className="text-center sm:text-start">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white ltr:tracking-tight">
                  {t.studioTitle}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                  {t.studioSubtitle}
                </p>
              </div>

              {batch.problem && (
                <ProblemBanner
                  error={batch.problem.error}
                  onDismiss={batch.clearProblem}
                  onOpenSettings={() => {
                    batch.clearProblem();
                    onOpenModelModal();
                  }}
                  onTryDemo={onTryDemo}
                  demoButtonLabel={demoButtonLabel}
                  demoHint={demoHint}
                />
              )}

              <BatchDropzone
                images={batch.images}
                onAddImages={batch.handleAddImages}
                isDemo={batch.isDemo}
                isEnteringDemo={batch.isEnteringDemo}
                demoFailed={batch.demoFailed}
                onTryDemo={onTryDemo}
                onExitDemo={batch.exitDemo}
              />

              {batch.images.length > 0 && (
                <BatchControls
                  images={batch.images}
                  isProcessingBatch={batch.isProcessingBatch}
                  waitingSeconds={batch.waitingSeconds}
                  onExtractAll={() => void batch.handleExtractAll()}
                  onStopBatch={batch.handleStopBatch}
                  onClearAll={batch.isDemo ? batch.exitDemo : batch.handleClearAll}
                  onOpenExportModal={onOpenExportModal}
                />
              )}

              <ImagePreviewList
                images={batch.images}
                disableExtract={batch.isProcessingBatch || batch.isProcessingSingle}
                onRemoveImage={batch.handleRemoveImage}
                onExtractSingle={(id) => void batch.handleExtractSingle(id)}
                onViewResult={(img) => onSelectImage(img.id)}
              />
            </div>
          </div>
        </section>

        <FeaturesSection />

        <FaqSection />
      </main>

      <Footer />

      {batch.pasteToast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-2xl bg-slate-900/95 dark:bg-sky-600/95 text-white text-xs font-bold shadow-xl backdrop-blur-md flex items-center gap-2 border border-white/10 animate-fade-in"
        >
          <ClipboardPaste
            aria-hidden="true"
            className="w-4 h-4 text-sky-400 dark:text-white flex-shrink-0"
          />
          <span>{t.pasteSuccess}</span>
        </div>
      )}

      {batch.pasteWarning && (
        <div
          role="alert"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] px-4 py-2.5 rounded-2xl bg-amber-600/95 text-white text-xs font-bold shadow-xl backdrop-blur-md flex items-center gap-2 border border-white/10 animate-fade-in"
        >
          <AlertTriangle aria-hidden="true" className="w-4 h-4 flex-shrink-0" />
          <span>{batch.pasteWarning}</span>
        </div>
      )}
    </div>
  );
};
