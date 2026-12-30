package com.languagelearn.lesson;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

/** A clue in Tamil that describes a word without saying it. */
@Embeddable
public record Hint(
    @Column(name = "hint_tamil") String tamil,
    @Column(name = "hint_latin") String latin,
    @Column(name = "hint_approved") Boolean approved) {}
