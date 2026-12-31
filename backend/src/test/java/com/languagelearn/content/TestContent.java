package com.languagelearn.content;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * Builds a small content folder. The words are made up, so nobody mistakes them for Tamil. The
 * picture of "one" needs credit, and the picture of "three" is a drawing.
 */
public class TestContent {
  private final Path dir;

  public TestContent(Path dir) throws IOException {
    this.dir = dir;
    for (String folder : List.of("themes", "pictures")) {
      Files.createDirectories(dir.resolve(folder));
    }
  }

  public TestContent theme(String... wordIds) throws IOException {
    var words = new ArrayList<String>();
    for (String id : wordIds) {
      Files.writeString(dir.resolve("pictures/" + id + ".jpg"), "picture of " + id);
      words.add(
          """
          {"id": "%1$s", "tamil": "tamil-%1$s", "latin": "latin-%1$s",
           "meaning": {"nb": "nb-%1$s", "en": "en-%1$s"},
           "picture": {"file": "%1$s.jpg", "source": "https://example.org/%1$s",
                       "author": "author-%1$s", "licence": "%2$s", "cropped": %3$s}}
          """
              .formatted(id, licence(id), id.equals("one")));
    }
    return themeFile(
        """
        {"id": "food", "position": 1, "name": {"nb": "Mat", "en": "Food"},
         "picture": "%s.jpg", "lessons": [{"id": "food-1", "words": [%s]}]}
        """
            .formatted(wordIds[0], String.join(",", words)));
  }

  private static String licence(String id) {
    return switch (id) {
      case "one" -> "CC BY 4.0";
      case "three" -> "Own drawing";
      default -> "CC0";
    };
  }

  public TestContent themeFile(String json) throws IOException {
    Files.writeString(dir.resolve("themes/food.json"), json);
    return this;
  }

  public TestContent approve(String... wordIds) {
    var files = files();
    var approvals = files.readApprovals();
    for (String id : wordIds) {
      var fingerprint = files.fingerprint(word(id));
      approvals.put(id, new Approval(LocalDate.of(2026, 1, 1), fingerprint));
    }
    files.writeApprovals(approvals);
    return this;
  }

  /** Gives a word a hint, which is not approved. */
  public TestContent hint(String id, String tamil) throws IOException {
    Path file = dir.resolve("themes/food.json");
    var word = "{\"id\": \"" + id + "\",";
    var hint = " \"hint\": {\"tamil\": \"" + tamil + "\", \"latin\": \"latin-hint\"},";
    Files.writeString(file, Files.readString(file).replace(word, word + hint));
    return this;
  }

  public TestContent approveHint(String id) {
    var files = files();
    var approvals = files.readApprovals();
    approvals.put(
        ContentFiles.hintKey(id),
        new Approval(LocalDate.of(2026, 1, 1), files.hintFingerprint(word(id))));
    files.writeApprovals(approvals);
    return this;
  }

  public ContentFiles files() {
    return new ContentFiles(dir);
  }

  ThemeFile.WordEntry word(String id) {
    return files().readThemes().getFirst().lessons().stream()
        .flatMap(lesson -> lesson.words().stream())
        .filter(word -> word.id().equals(id))
        .findFirst()
        .orElseThrow();
  }
}
