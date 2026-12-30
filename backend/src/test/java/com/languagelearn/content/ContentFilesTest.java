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
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class ContentFilesTest {
  @TempDir Path dir;
  private TestContent content;

  @BeforeEach
  void setUp() throws IOException {
    content = new TestContent(dir).theme("one").approve("one");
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

  @Test
  void changingThePictureRemovesTheApproval() throws IOException {
    Files.writeString(dir.resolve("pictures/one.jpg"), "changed");

    assertThat(isApproved()).isFalse();
  }

  @Test
  void aMissingPictureIsReportedWithTheWord() throws IOException {
    Files.delete(dir.resolve("pictures/one.jpg"));

    assertThatThrownBy(() -> content.files().readThemes())
        .isInstanceOf(InvalidContentException.class)
        .hasMessageContaining("missing or invalid picture: one.jpg");
  }

  @ParameterizedTest
  @CsvSource({
    "CC BY 4.0, CC BY-NC 4.0, unknown licence",
    "https://example.org/one, javascript:alert(1), needs an https link",
    "'\"cropped\": true', '\"other\": true', needs to say whether the photo is cropped"
  })
  void aPhotoThatCannotBeCreditedIsRejected(String text, String changed, String problem)
      throws IOException {
    Path file = dir.resolve("themes/food.json");
    Files.writeString(file, Files.readString(file).replace(text, changed));

    assertThatThrownBy(() -> content.files().readThemes())
        .isInstanceOf(InvalidContentException.class)
        .hasMessageContaining(problem);
  }

  @Test
  void aThemePhotoMustBelongToAWordSoThatItIsCredited() throws IOException {
    Files.writeString(dir.resolve("pictures/other.jpg"), "a photo nobody is credited for");
    Path file = dir.resolve("themes/food.json");
    Files.writeString(
        file,
        Files.readString(file).replace("\"picture\": \"one.jpg\"", "\"picture\": \"other.jpg\""));

    assertThatThrownBy(() -> content.files().readThemes())
        .isInstanceOf(InvalidContentException.class)
        .hasMessageContaining("food uses a photo that belongs to none of its words: other.jpg");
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

  @Test
  void aHintIsApprovedForItselfAndDoesNotTouchTheWord() throws IOException {
    content.hint("one", "tamil-hint");
    assertThat(isApproved()).isTrue();
    assertThat(isHintApproved()).isFalse();

    content.approveHint("one");
    assertThat(isHintApproved()).isTrue();
  }

  @ParameterizedTest
  @ValueSource(strings = {"tamil-hint", "latin-hint", "tamil-one", "nb-one", "en-one"})
  void changingTheHintOrItsWordRemovesTheApprovalOfTheHint(String text) throws IOException {
    content.hint("one", "tamil-hint").approveHint("one");
    Path file = dir.resolve("themes/food.json");
    Files.writeString(file, Files.readString(file).replace(text, "changed"));

    assertThat(isHintApproved()).isFalse();
  }

  @Test
  void aHintMustNotContainTheAnswer() throws IOException {
    content.hint("one", "it is tamil-one");

    assertThatThrownBy(() -> content.files().readThemes())
        .isInstanceOf(InvalidContentException.class)
        .hasMessageContaining("the hint of one gives the answer away");
  }

  private boolean isHintApproved() {
    var files = content.files();
    return files.isHintApproved(content.word("one"), files.readApprovals());
  }

  private boolean isApproved() {
    var files = content.files();
    return files.isApproved(content.word("one"), files.readApprovals());
  }
}
