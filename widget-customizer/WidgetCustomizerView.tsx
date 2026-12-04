import React from 'react';
import { WidgetStudioView } from './WidgetStudioView';

interface WidgetCustomizerViewProps {
  onOpenSimulator: () => void;
}

export const WidgetCustomizerView: React.FC<WidgetCustomizerViewProps> = (props) => {
  return <WidgetStudioView {...props} />;
};

export { WidgetStudioView };
