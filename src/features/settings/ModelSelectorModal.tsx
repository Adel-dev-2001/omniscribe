import React from 'react';
import { Cpu, RefreshCw } from 'lucide-react';
import type { AppSettings } from '../../types';
import { useTranslation } from '../../i18n/LanguageContext';
import { Modal, ModalFooter, ModalHeader } from '../../components/ui/Modal';
import { Button } from '../../components/ui/Button';
import { ApiKeyField } from './ApiKeyField';
import { ConnectionStatus } from './ConnectionStatus';
import { ModelInfoCard } from './ModelInfoCard';
import { useSettingsModalState } from './useSettingsModalState';

interface ModelSelectorModalProps {
  settings: AppSettings;
  isOpen: boolean;
  onClose: () => void;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onTryDemo?: () => void;
  demoButtonLabel?: string;
  demoHint?: string;
}

export const ModelSelectorModal: React.FC<ModelSelectorModalProps> = ({
  settings,
  isOpen,
  onClose,
  onUpdateSettings,
  onTryDemo,
  demoButtonLabel,
  demoHint
}) => {
  if (!isOpen) return null;
  return (
    <ModelSelectorModalContent
      settings={settings}
      onClose={onClose}
      onUpdateSettings={onUpdateSettings}
      onTryDemo={onTryDemo}
      demoButtonLabel={demoButtonLabel}
      demoHint={demoHint}
    />
  );
};

interface ModelSelectorModalContentProps {
  settings: AppSettings;
  onClose: () => void;
  onUpdateSettings: (newSettings: Partial<AppSettings>) => void;
  onTryDemo?: () => void;
  demoButtonLabel?: string;
  demoHint?: string;
}

const ModelSelectorModalContent: React.FC<ModelSelectorModalContentProps> = ({
  settings,
  onClose,
  onUpdateSettings,
  onTryDemo,
  demoButtonLabel,
  demoHint
}) => {
  const { t } = useTranslation();
  const state = useSettingsModalState({
    settings,
    onUpdateSettings,
    onClose
  });
  const hasKeyText = state.tempSettings.apiKey.trim().length > 0;
  const isChecking = state.checkPhase === 'checking';

  const handleDemoFromModal = onTryDemo
    ? () => {
        onClose();
        onTryDemo();
      }
    : undefined;

  return (
    <Modal
      isOpen
      onClose={onClose}
      ariaLabel={t.settingsTitle}
      maxWidthClassName="max-w-2xl"
      className="max-h-[90vh]"
    >
      <ModalHeader
        icon={<Cpu aria-hidden="true" className="w-5 h-5" />}
        iconClassName="bg-indigo-100 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400"
        title={t.settingsTitle}
        subtitle={t.settingsSubtitle}
        closeLabel={t.closeBtn}
        onClose={onClose}
      />

      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        <ApiKeyField
          apiKey={state.tempSettings.apiKey}
          rememberKey={state.tempSettings.rememberKey}
          onApiKeyChange={state.handleApiKeyChange}
          onApiKeyPaste={state.handleApiKeyPaste}
          onApiKeyBlur={state.handleApiKeyBlur}
          onRememberKeyChange={state.handleRememberKeyChange}
          onClearKey={state.handleClearKey}
        />

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <Button
            variant="indigo"
            onClick={() => void state.handleCheckConnection()}
            disabled={isChecking || !hasKeyText}
            className="gap-2 font-semibold shadow-sm"
          >
            <RefreshCw
              aria-hidden="true"
              className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`}
            />
            <span>{isChecking ? t.checkingConnection : t.checkConnection}</span>
          </Button>

          {!hasKeyText && handleDemoFromModal && (
            <button
              type="button"
              onClick={handleDemoFromModal}
              className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
            >
              {t.noKeyTryDemo}
            </button>
          )}
        </div>

        <ConnectionStatus
          phase={state.checkPhase}
          problem={state.checkProblem}
          apiKey={state.tempSettings.apiKey}
          onTryDemo={handleDemoFromModal}
          demoButtonLabel={demoButtonLabel}
          demoHint={demoHint}
        />

        <ModelInfoCard modelAvailable={state.modelAvailable} />
      </div>

      <ModalFooter className="justify-end">
        <div className="flex items-center gap-2 ms-auto">
          <Button variant="ghost" onClick={onClose} data-modal-action="close">
            {t.closeBtn}
          </Button>
          <Button
            variant="indigo"
            onClick={state.handleSave}
            data-modal-action="save"
            className="px-5"
          >
            {t.saveSettingsBtn}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
};
