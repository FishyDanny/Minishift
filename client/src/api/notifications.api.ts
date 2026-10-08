import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type { NotificationList } from '@shared/types/notification.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** GET /notifications/unread-count: the one cheap call the bell polls. */
export const getUnreadCount = async (): Promise<number> => {
  const { data } = await axios.get<{
    success: boolean;
    data: { unread: number };
  }>(`${BACKEND_URL}/notifications/unread-count`, { headers: authHeaders() });
  return data.data.unread;
};

/** GET /notifications: a page, newest first; `before` pages to older ones. */
export const getNotifications = async (
  before?: string | null,
): Promise<NotificationList> => {
  const { data } = await axios.get<{
    success: boolean;
    data: NotificationList;
  }>(`${BACKEND_URL}/notifications`, {
    params: before ? { before } : {},
    headers: authHeaders(),
  });
  return data.data;
};

export const markNotificationRead = async (id: string): Promise<void> => {
  await axios.post(
    `${BACKEND_URL}/notifications/${id}/read`,
    {},
    { headers: authHeaders() },
  );
};

export const markAllNotificationsRead = async (): Promise<void> => {
  await axios.post(
    `${BACKEND_URL}/notifications/read-all`,
    {},
    { headers: authHeaders() },
  );
};
