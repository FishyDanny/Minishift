import Button from './Button';
import { primaryAction } from '../config';

export default function MobileTrialAction() {
  const action = primaryAction();

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 border-t border-line-strong bg-panel p-3 md:hidden">
      <Button href={action.href} className="w-full" label={action.ariaLabel}>
        {action.label}
      </Button>
    </div>
  );
}
