package com.languagelearn.content;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import javax.xml.parsers.DocumentBuilderFactory;
import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestFactory;

/** Checks the content folder that children use. It cannot tell whether the Tamil is right. */
class RealContentTest {
  private final ContentFiles files = new ContentFiles(Path.of("../content"));

  @TestFactory
  List<DynamicTest> everyThemeHasTwoLessonsOfFiveWords() {
    return files.readThemes().stream()
        .map(theme ->
            DynamicTest.dynamicTest(
                theme.id(),
                () ->
                    assertThat(theme.lessons())
                        .hasSize(2)
                        .allSatisfy(lesson -> assertThat(lesson.words()).hasSize(5))))
        .toList();
  }

  @Test
  void everyWordHasAHint() {
    assertThat(files.readThemes())
        .flatExtracting(ThemeFile::lessons)
        .flatExtracting(ThemeFile.LessonEntry::words)
        .allSatisfy(word -> assertThat(word.hint()).as(word.id()).isNotNull());
  }

  @Test
  void themesHaveDifferentPositions() {
    assertThat(files.readThemes()).extracting(ThemeFile::position).doesNotHaveDuplicates();
  }

  @Test
  void everyDrawingCanBeRead() throws Exception {
    var parser = DocumentBuilderFactory.newInstance().newDocumentBuilder();
    try (var pictures = Files.newDirectoryStream(files.picture(""), "*.svg")) {
      for (Path picture : pictures) {
        assertThat(parser.parse(picture.toFile()).getDocumentElement().getTagName())
            .as(picture.toString())
            .isEqualTo("svg");
      }
    }
  }
}
