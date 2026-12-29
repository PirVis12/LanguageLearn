package com.languagelearn.content;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class ContentFilesTest {
  @TempDir Path dir;
  private TestContent content;

  @BeforeEach
  void setUp() throws IOException {
    content = new TestContent(dir).theme("one").recording("one").approve("one");
  }

  @Test
  void anApprovedWordStaysApprovedWhileNothingChanges() {
    assertThat(isApproved()).isTrue();
  }

  @ParameterizedTest
  @ValueSource(strings = {"tamil-one", "latin-one", "nb-one", "en-one"})
  void changingAnyTextRemovesTheApproval(String text) throws IOException {
    Path file = dir.resolve("themes/food.json");
    Files.writeString(file, Files.readString(file).replace(text, "changed"));

    assertThat(isApproved()).isFalse();
  }

  @ParameterizedTest
  @ValueSource(strings = {"pictures/one.jpg", "audio/one.mp3"})
  void changingThePictureOrRecordingRemovesTheApproval(String file) throws IOException {
    Files.writeString(dir.resolve(file), "changed");

    assertThat(isApproved()).isFalse();
  }

  @Test
  void aPlaceholderDoesNotReplaceAMissingRecording() throws IOException {
    Files.delete(dir.resolve("audio/one.mp3"));
    content.placeholder("one");

    assertThat(isApproved()).isFalse();
  }

  @Test
  void aMissingPictureIsReportedWithTheWord() throws IOException {
    Files.delete(dir.resolve("pictures/one.jpg"));

    assertThatThrownBy(() -> content.files().readThemes())
        .isInstanceOf(InvalidContentException.class)
        .hasMessageContaining("missing or invalid picture: one.jpg");
  }

  @Test
  void duplicateIdsAreRejected() throws IOException {
    content.theme("one", "one");

    assertThatThrownBy(() -> content.files().readThemes())
        .isInstanceOf(InvalidContentException.class)
        .hasMessageContaining("id used twice: one");
  }

  @Test
  void aBrokenFileIsReportedByName() throws IOException {
    content.themeFile("{ not json");

    assertThatThrownBy(() -> content.files().readThemes())
        .isInstanceOf(InvalidContentException.class)
        .hasMessageContaining("food.json");
  }

  private boolean isApproved() {
    var files = content.files();
    return files.isApproved(content.word("one"), files.readApprovals());
  }
}
