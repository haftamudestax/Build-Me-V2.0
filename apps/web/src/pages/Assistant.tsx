import { featureFlags } from "../config/featureFlags";
import { AssistantChat } from "../components/Assistant/AssistantChat";

/**
 * Visitor-facing assistant page. Renders nothing unless the
 * VITE_FEATURE_ASSISTANT flag is on, so the route is inert until go-live.
 */
export default function AssistantPage() {
  return <AssistantChat />;
}
