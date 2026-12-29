package com.languagelearn.content;

import java.time.LocalDate;

/** A yes from the content owner, valid only for the content with this fingerprint. */
public record Approval(LocalDate date, String fingerprint) {}
