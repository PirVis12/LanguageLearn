package com.languagelearn.lesson;

import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;

@Entity
public class Word {
  @Id private String id;
  private int position;
  private String tamil;
  private String latin;
  private String meaningNb;
  private String meaningEn;
  @Embedded private Picture picture;
  @Embedded private Hint hint;
  private boolean approved;

  @ManyToOne(fetch = FetchType.LAZY)
  private Lesson lesson;

  protected Word() {}

  public Word(
      String id,
      String tamil,
      String latin,
      String meaningNb,
      String meaningEn,
      Picture picture,
      Hint hint,
      boolean approved) {
    this.id = id;
    this.tamil = tamil;
    this.latin = latin;
    this.meaningNb = meaningNb;
    this.meaningEn = meaningEn;
    this.picture = picture;
    this.hint = hint;
    this.approved = approved;
  }

  void placeIn(Lesson lesson, int position) {
    this.lesson = lesson;
    this.position = position;
  }

  public String getId() {
    return id;
  }

  public String getTamil() {
    return tamil;
  }

  public String getLatin() {
    return latin;
  }

  public String getMeaningNb() {
    return meaningNb;
  }

  public String getMeaningEn() {
    return meaningEn;
  }

  public Picture getPicture() {
    return picture;
  }

  /** Null when the word has no hint that may be shown. */
  public Hint getHint() {
    return hint;
  }

  public boolean isApproved() {
    return approved;
  }
}
