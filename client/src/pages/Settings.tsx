import PlaceholderPage from '../components/AppShell/PlaceholderPage';

export default function Settings() {
  return (
    <PlaceholderPage
      title="Settings"
      subtitle="Workspace, compliance and notification preferences."
      icon="gear"
      note="Settings covers workspace identity, compliance thresholds (rest breaks, max hours), notification preferences and data retention. Some options require a backend config endpoint that is still being wired."
    />
  );
}