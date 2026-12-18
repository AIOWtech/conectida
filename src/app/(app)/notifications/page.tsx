import { PageHeader } from "@/components/layout/page-header";
import { NotificationList } from "./notification-list";

export default function NotificationsPage() {
  return (
    <>
      <PageHeader title="Notifications" description="Reactions, replies, requests and activity across Conectida." />
      <NotificationList />
    </>
  );
}
