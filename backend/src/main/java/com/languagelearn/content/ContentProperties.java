package com.languagelearn.content;

import java.nio.file.Path;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("content")
public record ContentProperties(Path dir, boolean showUnapproved) {}
