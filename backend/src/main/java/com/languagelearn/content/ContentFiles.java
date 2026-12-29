package com.languagelearn.content;

import com.languagelearn.content.ThemeFile.LessonEntry;
import com.languagelearn.content.ThemeFile.WordEntry;
import java.io.IOException;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.TreeMap;
import java.util.regex.Pattern;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.SerializationFeature;
import tools.jackson.databind.json.JsonMapper;

/** Reads the content folder and decides which words are approved. */
public class ContentFiles {
  private static final Pattern ID = Pattern.compile("[a-z0-9-]{1,50}");
  private static final Pattern FILE_NAME = Pattern.compile("[a-z0-9-]+\\.(jpg|png|svg)");

  private final Path dir;
  private final JsonMapper json =
      JsonMapper.builder().enable(SerializationFeature.INDENT_OUTPUT).build();

  public ContentFiles(Path dir) {
    this.dir = dir;
  }

  /** All themes, checked for missing fields, missing pictures and duplicate ids. */
  public List<ThemeFile> readThemes() {
    List<Path> files;
    try (var paths = Files.list(dir.resolve("themes"))) {
      files = paths.filter(path -> path.toString().endsWith(".json")).sorted().toList();
    } catch (IOException e) {
      throw new InvalidContentException("Cannot read the themes in " + dir.toAbsolutePath(), e);
    }
    var ids = new HashSet<String>();
    return files.stream().map(file -> readTheme(file, ids)).toList();
  }

  public Path picture(String file) {
    return dir.resolve("pictures").resolve(file);
  }

  /** The recording by a Tamil speaker, if there is one. */
  public Optional<Path> recording(WordEntry word) {
    return existing(dir.resolve("audio").resolve(word.id() + ".mp3"));
  }

  /** A stand-in for development. It never counts towards approval. */
  public Optional<Path> placeholder(WordEntry word) {
    return existing(dir.resolve("audio-placeholder").resolve(word.id() + ".mp3"));
  }

  public Map<String, Approval> readApprovals() {
    Path file = approvalsFile();
    if (!Files.exists(file)) {
      return new TreeMap<>();
    }
    try {
      return json.readValue(file, new TypeReference<TreeMap<String, Approval>>() {});
    } catch (JacksonException e) {
      throw new InvalidContentException("Cannot read " + file, e);
    }
  }

  public void writeApprovals(Map<String, Approval> approvals) {
    json.writeValue(approvalsFile(), approvals);
  }

  public boolean isApproved(WordEntry word, Map<String, Approval> approvals) {
    Approval approval = approvals.get(word.id());
    return approval != null && fingerprint(word).filter(approval.fingerprint()::equals).isPresent();
  }

  /** Changes when anything a child sees or hears changes. Empty when there is no recording. */
  public Optional<String> fingerprint(WordEntry word) {
    return recording(word).map(audio -> fingerprint(word, audio));
  }

  private String fingerprint(WordEntry word, Path audio) {
    try {
      var digest = MessageDigest.getInstance("SHA-256");
      add(digest, word.tamil().getBytes(StandardCharsets.UTF_8));
      add(digest, word.latin().getBytes(StandardCharsets.UTF_8));
      add(digest, word.meaning().nb().getBytes(StandardCharsets.UTF_8));
      add(digest, word.meaning().en().getBytes(StandardCharsets.UTF_8));
      add(digest, Files.readAllBytes(picture(word.picture().file())));
      add(digest, Files.readAllBytes(audio));
      return HexFormat.of().formatHex(digest.digest());
    } catch (IOException e) {
      throw new InvalidContentException("Cannot read the files for " + word.id(), e);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  /** The length goes first, so that text cannot move between fields unnoticed. */
  private static void add(MessageDigest digest, byte[] part) {
    digest.update(ByteBuffer.allocate(Integer.BYTES).putInt(part.length).array());
    digest.update(part);
  }

  private ThemeFile readTheme(Path file, Set<String> ids) {
    ThemeFile theme;
    try {
      theme = json.readValue(file, ThemeFile.class);
    } catch (JacksonException e) {
      throw new InvalidContentException("Cannot read " + file, e);
    }
    checkId(file, theme.id(), ids);
    checkText(file, theme.id(), theme.name());
    checkPicture(file, theme.id(), theme.picture());
    check(theme.lessons() != null, file, theme.id() + " has no lessons");
    for (LessonEntry lesson : theme.lessons()) {
      checkId(file, lesson.id(), ids);
      check(lesson.words() != null, file, lesson.id() + " has no words");
      for (WordEntry word : lesson.words()) {
        checkId(file, word.id(), ids);
        check(hasText(word.tamil()), file, word.id() + " has no Tamil text");
        check(hasText(word.latin()), file, word.id() + " has no Latin spelling");
        checkText(file, word.id(), word.meaning());
        var picture = word.picture();
        check(picture != null, file, word.id() + " has no picture");
        checkPicture(file, word.id(), picture.file());
        check(
            hasText(picture.source()) && hasText(picture.author()) && hasText(picture.licence()),
            file,
            word.id() + " needs source, author and licence for its picture");
      }
    }
    return theme;
  }

  private void checkId(Path file, String id, Set<String> ids) {
    check(id != null && ID.matcher(id).matches(), file, "invalid id: " + id);
    check(ids.add(id), file, "id used twice: " + id);
  }

  private void checkText(Path file, String id, ThemeFile.Text text) {
    check(
        text != null && hasText(text.nb()) && hasText(text.en()),
        file,
        id + " needs text in both Norwegian and English");
  }

  private void checkPicture(Path file, String id, String picture) {
    check(
        picture != null
            && FILE_NAME.matcher(picture).matches()
            && Files.isRegularFile(picture(picture)),
        file,
        id + " has a missing or invalid picture: " + picture);
  }

  private static void check(boolean valid, Path file, String problem) {
    if (!valid) {
      throw new InvalidContentException(file.getFileName() + ": " + problem);
    }
  }

  private static boolean hasText(String text) {
    return text != null && !text.isBlank();
  }

  private Path approvalsFile() {
    return dir.resolve("approvals.json");
  }

  private static Optional<Path> existing(Path path) {
    return Files.isRegularFile(path) ? Optional.of(path) : Optional.empty();
  }
}
