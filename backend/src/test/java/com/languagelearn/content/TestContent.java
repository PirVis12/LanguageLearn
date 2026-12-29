package com.languagelearn.content;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/** Builds a small content folder. The words are made up, so nobody mistakes them for Tamil. */
public class TestContent {
  private final Path dir;

  public TestContent(Path dir) throws IOException {
    this.dir = dir;
    for (String folder : List.of("themes", "pictures", "audio", "audio-placeholder")) {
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
           "picture": {"file": "%1$s.jpg", "source": "s", "author": "a", "licence": "CC0"}}
          """
              .formatted(id));
    }
    return themeFile(
        """
        {"id": "food", "position": 1, "name": {"nb": "Mat", "en": "Food"},
         "picture": "%s.jpg", "lessons": [{"id": "food-1", "words": [%s]}]}
        """
            .formatted(wordIds[0], String.join(",", words)));
  }

  public TestContent themeFile(String json) throws IOException {
    Files.writeString(dir.resolve("themes/food.json"), json);
    return this;
  }

  public TestContent recording(String... wordIds) throws IOException {
    for (String id : wordIds) {
      Files.writeString(dir.resolve("audio/" + id + ".mp3"), "recording of " + id);
    }
    return this;
  }

  public TestContent placeholder(String id) throws IOException {
    Files.writeString(dir.resolve("audio-placeholder/" + id + ".mp3"), "placeholder of " + id);
    return this;
  }

  public TestContent approve(String... wordIds) {
    var files = files();
    var approvals = files.readApprovals();
    for (String id : wordIds) {
      var fingerprint = files.fingerprint(word(id)).orElseThrow();
      approvals.put(id, new Approval(LocalDate.of(2026, 1, 1), fingerprint));
    }
    files.writeApprovals(approvals);
    return this;
  }

  public ContentFiles files() {
    return new ContentFiles(dir);
  }

  ThemeFile.WordEntry word(String id) {
    return files().readThemes().getFirst().lessons().getFirst().words().stream()
        .filter(word -> word.id().equals(id))
        .findFirst()
        .orElseThrow();
  }
}
