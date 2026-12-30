package com.languagelearn.content;

import com.languagelearn.content.ThemeFile.LessonEntry;
import com.languagelearn.content.ThemeFile.PictureEntry;
import com.languagelearn.content.ThemeFile.WordEntry;
import com.languagelearn.lesson.Picture;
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

  private static final Pattern PHOTO_LICENCE = Pattern.compile("CC0|Public domain|CC BY \\d\\.\\d");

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
    return approval != null && approval.fingerprint().equals(fingerprint(word));
  }

  /** A hint is approved on its own, so adding one does not remove the approval of its word. */
  public boolean isHintApproved(WordEntry word, Map<String, Approval> approvals) {
    Approval approval = approvals.get(hintKey(word.id()));
    return word.hint() != null
        && approval != null
        && approval.fingerprint().equals(hintFingerprint(word));
  }

  /** Where the approval of a hint is stored. An id has no slash, so this is never a word. */
  static String hintKey(String wordId) {
    return wordId + "/hint";
  }

  /** Changes when anything a child sees changes. */
  public String fingerprint(WordEntry word) {
    try {
      return fingerprint(
          utf8(word.tamil()),
          utf8(word.latin()),
          utf8(word.meaning().nb()),
          utf8(word.meaning().en()),
          Files.readAllBytes(picture(word.picture().file())));
    } catch (IOException e) {
      throw new InvalidContentException("Cannot read the files for " + word.id(), e);
    }
  }

  /** Contains the word with its meaning and picture, because the hint has to fit all of it. */
  public String hintFingerprint(WordEntry word) {
    return fingerprint(
        utf8(fingerprint(word)), utf8(word.hint().tamil()), utf8(word.hint().latin()));
  }

  private static String fingerprint(byte[]... parts) {
    try {
      var digest = MessageDigest.getInstance("SHA-256");
      for (byte[] part : parts) {
        add(digest, part);
      }
      return HexFormat.of().formatHex(digest.digest());
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }

  private static byte[] utf8(String text) {
    return text.getBytes(StandardCharsets.UTF_8);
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
        checkHint(file, word);
        var picture = word.picture();
        check(picture != null, file, word.id() + " has no picture");
        checkPicture(file, word.id(), picture.file());
        check(
            hasText(picture.source()) && hasText(picture.author()) && hasText(picture.licence()),
            file,
            word.id() + " needs source, author and licence for its picture");
        checkCredit(file, word.id(), picture);
      }
    }
    check(
        theme.picture().endsWith(".svg") || theme.hasWordWithPicture(theme.picture()),
        file,
        theme.id() + " uses a photo that belongs to none of its words: " + theme.picture());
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

  private void checkHint(Path file, WordEntry word) {
    var hint = word.hint();
    if (hint == null) {
      return;
    }
    check(
        hasText(hint.tamil()) && hasText(hint.latin()),
        file,
        "the hint of " + word.id() + " needs Tamil text and Latin spelling");
    check(
        !hint.tamil().contains(word.tamil()),
        file,
        "the hint of " + word.id() + " gives the answer away");
  }

  private void checkPicture(Path file, String id, String picture) {
    check(
        picture != null
            && FILE_NAME.matcher(picture).matches()
            && Files.isRegularFile(picture(picture)),
        file,
        id + " has a missing or invalid picture: " + picture);
  }

  /** The credits page links to the source, and the licences ask us to say what was changed. */
  private void checkCredit(Path file, String id, PictureEntry picture) {
    if (picture.licence().equals(Picture.OWN_DRAWING)) {
      return;
    }
    check(
        PHOTO_LICENCE.matcher(picture.licence()).matches(),
        file,
        id + " has an unknown licence: " + picture.licence());
    check(picture.source().startsWith("https://"), file, id + " needs an https link as source");
    check(picture.cropped() != null, file, id + " needs to say whether the photo is cropped");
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
}
