package com.languagelearn.content;

import com.languagelearn.content.ThemeFile.WordEntry;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Goes through unapproved words and hints one by one. Start it with {@code scripts/approve.sh}. */
public class ApproveCommand {
  /** Shows a picture to the reviewer. */
  interface Viewer {
    void open(Path file) throws IOException;
  }

  private final ContentFiles files;
  private final BufferedReader in;
  private final PrintStream out;
  private final Viewer pictures;

  ApproveCommand(ContentFiles files, BufferedReader in, PrintStream out, Viewer pictures) {
    this.files = files;
    this.in = in;
    this.out = out;
    this.pictures = pictures;
  }

  public static void main(String[] args) throws IOException {
    var in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
    var out = new PrintStream(System.out, true, StandardCharsets.UTF_8);
    new ApproveCommand(
            new ContentFiles(Path.of(args[0])),
            in,
            out,
            picture -> new ProcessBuilder("open", picture.toString()).start())
        .run();
  }

  void run() throws IOException {
    List<WordEntry> words =
        files.readThemes().stream()
            .flatMap(theme -> theme.lessons().stream())
            .flatMap(lesson -> lesson.words().stream())
            .toList();
    int approved = 0;
    for (WordEntry word : words) {
      if (!files.isApproved(word, files.readApprovals())) {
        String answer = askAboutWord(word);
        if (answer.equals("q")) {
          break;
        }
        approved += answer.equals("y") ? 1 : 0;
      }
      if (word.hint() != null && !files.isHintApproved(word, files.readApprovals())) {
        String answer = askAboutHint(word);
        if (answer.equals("q")) {
          break;
        }
        approved += answer.equals("y") ? 1 : 0;
      }
    }
    out.printf("%nApproved now: %d. Still waiting: %d.%n", approved, countWaiting(words));
  }

  private String askAboutWord(WordEntry word) throws IOException {
    out.printf(
        "%n%s  (%s)%n  Norwegian: %s%n  English:   %s%n",
        word.tamil(), word.latin(), word.meaning().nb(), word.meaning().en());
    // Taken before the reviewer looks, so a file changed meanwhile is not approved by accident.
    String fingerprint = files.fingerprint(word);
    pictures.open(files.picture(word.picture().file()));
    return askAndSave(word.id(), fingerprint);
  }

  private String askAboutHint(WordEntry word) throws IOException {
    out.printf(
        "%nHint for %s  (%s, %s)%n  %s%n  %s%n",
        word.tamil(), word.latin(), word.meaning().nb(), word.hint().tamil(), word.hint().latin());
    return askAndSave(ContentFiles.hintKey(word.id()), files.hintFingerprint(word));
  }

  private String askAndSave(String key, String fingerprint) throws IOException {
    String answer = ask();
    if (answer.equals("y")) {
      Map<String, Approval> approvals = files.readApprovals();
      approvals.put(key, new Approval(LocalDate.now(), fingerprint));
      files.writeApprovals(approvals);
    }
    return answer;
  }

  private long countWaiting(List<WordEntry> words) {
    Map<String, Approval> approvals = files.readApprovals();
    return words.stream().filter(word -> !files.isApproved(word, approvals)).count()
        + words.stream()
            .filter(word -> word.hint() != null && !files.isHintApproved(word, approvals))
            .count();
  }

  private String ask() throws IOException {
    while (true) {
      out.print("  Is everything correct? y = yes, n = no, q = quit: ");
      String line = in.readLine();
      String answer = line == null ? "q" : line.strip().toLowerCase();
      switch (answer) {
        case "y", "n", "q" -> {
          return answer;
        }
        default -> out.println("  Please answer y, n or q.");
      }
    }
  }
}
