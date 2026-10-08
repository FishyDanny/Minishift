import axios from 'axios';
import { BACKEND_URL } from '../config';
import { getUser } from '../utils/sessionUtils';
import type {
  CalendarFeedLink,
  CalendarFeedStatus,
} from '@shared/types/calendar-feed.types';

const authHeaders = () => ({
  'x-employee-id': getUser()?.id,
});

/** GET /calendar/feed: whether the signed-in person has a feed. Never its URL. */
export const getCalendarFeedStatus = async (): Promise<CalendarFeedStatus> => {
  const { data } = await axios.get<{
    success: boolean;
    data: CalendarFeedStatus;
  }>(`${BACKEND_URL}/calendar/feed`, { headers: authHeaders() });
  return data.data;
};

/**
 * POST /calendar/feed: makes a feed, ending any the person had. The answer is
 * the only time its URL is shown, so the caller must display it at once.
 */
export const createCalendarFeed = async (): Promise<CalendarFeedLink> => {
  const { data } = await axios.post<{
    success: boolean;
    data: CalendarFeedLink;
  }>(`${BACKEND_URL}/calendar/feed`, {}, { headers: authHeaders() });
  return data.data;
};

/** DELETE /calendar/feed: ends the feed, so its link stops working at once. */
export const deleteCalendarFeed = async (): Promise<void> => {
  await axios.delete(`${BACKEND_URL}/calendar/feed`, {
    headers: authHeaders(),
  });
};
