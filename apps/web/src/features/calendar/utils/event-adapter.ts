import type { CalendarEvent, CalendarFeedItem } from '@health-tracker/shared';

export function calendarEventToFeedItem(ev: CalendarEvent): CalendarFeedItem {
  return {
    id: ev.id,
    type: 'event',
    title: ev.title,
    description: ev.description,
    location: ev.location,
    startTime: ev.startTime,
    endTime: ev.endTime,
    isAllDay: Boolean(ev.isAllDay),
    tagId: ev.tagId,
    tag: ev.tag,
    subjectId: ev.subjectId,
    activityCategoryId: ev.activityCategoryId,
    durationMinutes: ev.durationMinutes,
    photoUrl: ev.photoUrl,
    emoji: ev.emoji,
    originalItem: ev,
    isRecurring: ev.isRecurring,
    recurringEventId: ev.recurringEventId,
    recurrence: ev.recurrence,
  };
}
