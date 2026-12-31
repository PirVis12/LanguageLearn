package com.languagelearn.classroom;

/** All that a teacher sees about a child here. The nickname is needed to know who is asking. */
public record Pupil(long childId, String nickname, String animal, boolean accepted) {
  /** Without the nickname, so that it cannot end up in a log. */
  @Override
  public String toString() {
    return "Pupil[childId=" + childId + "]";
  }
}
