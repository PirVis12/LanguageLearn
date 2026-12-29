package com.languagelearn.lesson;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.util.ArrayList;
import java.util.List;

@Entity
public class Theme {
  @Id private String id;
  private int position;
  private String nameNb;
  private String nameEn;
  private String picture;

  @OneToMany(mappedBy = "theme", cascade = CascadeType.ALL)
  @OrderBy("position")
  private List<Lesson> lessons = new ArrayList<>();

  protected Theme() {}

  public Theme(String id, int position, String nameNb, String nameEn, String picture) {
    this.id = id;
    this.position = position;
    this.nameNb = nameNb;
    this.nameEn = nameEn;
    this.picture = picture;
  }

  public void addLesson(Lesson lesson) {
    lesson.placeIn(this, lessons.size());
    lessons.add(lesson);
  }

  public String getId() {
    return id;
  }

  public String getNameNb() {
    return nameNb;
  }

  public String getNameEn() {
    return nameEn;
  }

  public String getPicture() {
    return picture;
  }

  public List<Lesson> getLessons() {
    return lessons;
  }
}
