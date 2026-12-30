package com.languagelearn.lesson;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** A picture file and what its licence asks us to say about it. */
@Embeddable
public record Picture(
    @Column(name = "picture") String file,
    @Column(name = "picture_source") String source,
    @Column(name = "picture_author") String author,
    @Column(name = "picture_licence") String licence,
    @Column(name = "picture_cropped") boolean cropped) {

  /** The licence of drawings made for this app, which need no credit. */
  public static final String OWN_DRAWING = "Own drawing";
}
