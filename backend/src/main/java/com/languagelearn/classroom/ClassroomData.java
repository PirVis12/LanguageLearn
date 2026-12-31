package com.languagelearn.classroom;

import java.time.Instant;

/** What is stored about a classroom, for the teacher who asks for everything. */
public record ClassroomData(String name, String code, Instant createdAt, int pupils) {}
