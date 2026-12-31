package com.languagelearn.classroom;

/** The classroom of a child as the parent sees it. */
public record Membership(long childId, String classroom, String teacher, boolean accepted) {}
