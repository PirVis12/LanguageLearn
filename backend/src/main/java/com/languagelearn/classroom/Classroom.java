package com.languagelearn.classroom;

import java.util.List;

/** A classroom as its teacher sees it. */
public record Classroom(long id, String name, String code, List<Pupil> pupils) {}
