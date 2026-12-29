package com.languagelearn.lesson;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.util.ArrayList;
import java.util.List;

@Entity
public class Lesson {
  @Id private String id;
  private int position;

  @ManyToOne(fetch = FetchType.LAZY)
  private Theme theme;

  @OneToMany(mappedBy = "lesson", cascade = CascadeType.ALL)
  @OrderBy("position")
  private List<Word> words = new ArrayList<>();

  protected Lesson() {}

  public Lesson(String id) {
    this.id = id;
  }

  void placeIn(Theme theme, int position) {
    this.theme = theme;
    this.position = position;
  }

  public void addWord(Word word) {
    word.placeIn(this, words.size());
    words.add(word);
  }

  public String getId() {
    return id;
  }

  public List<Word> getWords() {
    return words;
  }
}
