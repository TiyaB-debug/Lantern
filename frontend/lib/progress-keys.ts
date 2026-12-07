const keys = new Set([
    "lantern-profile-v1",
    "lantern-saved-v1",
    "lantern-quick-draft-v1",
    "lantern-full-assessment-v1",
    "lantern-priorities-v1",
    "lantern-transition-role-v1",
  ]);
  
  export function isProgressKey(key: string) {
    return (
      keys.has(key) ||
      /^lantern-transition-role-v1:[0-9]{2}-[0-9]{4}\.[0-9]{2}$/.test(key)
    );
  }
  
  export type AccountProgress = {
    key: string;
    value: string | null;
    version: number;
  };
  
  export function progressLabel(key: string) {
    if (key.startsWith("lantern-transition-role-v1:")) {
      return "Transition plan " + key.split(":")[1];
    }
  
    const labels: Record<string, string> = {
      "lantern-profile-v1": "Completed quick check",
      "lantern-saved-v1": "Saved careers",
      "lantern-quick-draft-v1": "Unfinished quick check",
      "lantern-full-assessment-v1": "Full reflection",
      "lantern-priorities-v1": "Earlier priorities",
      "lantern-transition-role-v1": "Selected transition role",
    };
  
    return labels[key] ?? "Progress";
  }