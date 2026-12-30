package com.languagelearn.child;

import java.time.LocalDate;

/** The best stars for a lesson on one map, and when it was last finished. */
public record LessonResult(String track, String lessonId, int stars, LocalDate finishedOn) {}
