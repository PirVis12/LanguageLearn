package com.languagelearn.classroom;

/** The best stars of a pupil for a lesson on one map. The teacher does not see when it was. */
public record PupilResult(long childId, String track, String lessonId, int stars) {}
