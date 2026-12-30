package com.languagelearn.content;

import com.languagelearn.content.ThemeFile.LessonEntry;
import com.languagelearn.content.ThemeFile.PictureEntry;
import com.languagelearn.content.ThemeFile.WordEntry;
import com.languagelearn.lesson.Hint;
import com.languagelearn.lesson.Lesson;
import com.languagelearn.lesson.Picture;
import com.languagelearn.lesson.Theme;
import com.languagelearn.lesson.ThemeRepository;
import com.languagelearn.lesson.Word;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.SmartInitializingSingleton;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Replaces the database content with the content folder at startup. Unapproved words stop here, so
 * no query further in can show them by mistake. It happens before the web server starts, because
 * the database can still have unapproved words from the last time the app ran in development mode.
 */
@Component
public class ContentImporter implements SmartInitializingSingleton {
  /** The exercises need three pictures to choose between. */
  static final int MIN_WORDS = 3;

  private static final Logger log = LoggerFactory.getLogger(ContentImporter.class);

  private final ContentProperties properties;
  private final ContentFiles files;
  private final ThemeRepository themes;

  public ContentImporter(ContentProperties properties, ThemeRepository themes) {
    this.properties = properties;
    this.files = new ContentFiles(properties.dir());
    this.themes = themes;
  }

  @Override
  @Transactional
  public void afterSingletonsInstantiated() {
    Map<String, Approval> approvals = files.readApprovals();
    List<Theme> imported =
        files.readThemes().stream()
            .map(theme -> toTheme(theme, approvals))
            .filter(theme -> !theme.getLessons().isEmpty())
            .toList();
    themes.deleteAll();
    themes.flush();
    themes.saveAll(imported);
    log.info("Imported {} themes from {}", imported.size(), properties.dir().toAbsolutePath());
  }

  private Theme toTheme(ThemeFile file, Map<String, Approval> approvals) {
    var lessons = new ArrayList<Lesson>();
    var shownPictures = new ArrayList<String>();
    for (LessonEntry entry : file.lessons()) {
      List<WordEntry> visible =
          entry.words().stream()
              .filter(word -> properties.showUnapproved() || files.isApproved(word, approvals))
              .toList();
      if (visible.size() < MIN_WORDS) {
        log.warn("Lesson {} is hidden: it has {} approved words", entry.id(), visible.size());
        continue;
      }
      var lesson = new Lesson(entry.id());
      visible.forEach(word -> lesson.addWord(toWord(word, approvals)));
      lessons.add(lesson);
      visible.forEach(word -> shownPictures.add(word.picture().file()));
    }
    var picture = themePicture(file, shownPictures);
    var theme = new Theme(file.id(), file.position(), file.name().nb(), file.name().en(), picture);
    lessons.forEach(theme::addLesson);
    return theme;
  }

  /** The picture of a hidden word is not approved or credited, so another word lends its own. */
  private static String themePicture(ThemeFile file, List<String> shownPictures) {
    boolean hidden =
        file.hasWordWithPicture(file.picture()) && !shownPictures.contains(file.picture());
    return hidden && !shownPictures.isEmpty() ? shownPictures.getFirst() : file.picture();
  }

  private Word toWord(WordEntry word, Map<String, Approval> approvals) {
    return new Word(
        word.id(),
        word.tamil(),
        word.latin(),
        word.meaning().nb(),
        word.meaning().en(),
        toPicture(word.picture()),
        toHint(word, approvals),
        files.isApproved(word, approvals));
  }

  /** An unapproved hint stops here, also when its word is approved. */
  private Hint toHint(WordEntry word, Map<String, Approval> approvals) {
    boolean approved = files.isHintApproved(word, approvals);
    if (word.hint() == null || !(approved || properties.showUnapproved())) {
      return null;
    }
    return new Hint(word.hint().tamil(), word.hint().latin(), approved);
  }

  private Picture toPicture(PictureEntry picture) {
    return new Picture(
        picture.file(),
        picture.source(),
        picture.author(),
        picture.licence(),
        Boolean.TRUE.equals(picture.cropped()));
  }
}
