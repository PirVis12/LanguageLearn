package com.languagelearn.lesson;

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
  private String picture;
  private String audio;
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
      String picture,
      String audio,
      boolean approved) {
    this.id = id;
    this.tamil = tamil;
    this.latin = latin;
    this.meaningNb = meaningNb;
    this.meaningEn = meaningEn;
    this.picture = picture;
    this.audio = audio;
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

  public String getPicture() {
    return picture;
  }

  /** Path below the content folder, or null when there is no sound yet (development only). */
  public String getAudio() {
    return audio;
  }

  public boolean isApproved() {
    return approved;
  }
}
