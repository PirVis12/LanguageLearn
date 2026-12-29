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

/** Goes through unapproved words one by one. Start it with {@code scripts/approve.sh}. */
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
    Map<String, Approval> approvals = files.readApprovals();
    List<WordEntry> waiting =
        files.readThemes().stream()
            .flatMap(theme -> theme.lessons().stream())
            .flatMap(lesson -> lesson.words().stream())
            .filter(word -> !files.isApproved(word, approvals))
            .toList();
    int approved = 0;
    for (WordEntry word : waiting) {
      out.printf(
          "%n%s  (%s)%n  Norwegian: %s%n  English:   %s%n",
          word.tamil(), word.latin(), word.meaning().nb(), word.meaning().en());
      // Taken before the reviewer looks, so a file changed meanwhile is not approved by accident.
      String fingerprint = files.fingerprint(word);
      pictures.open(files.picture(word.picture().file()));
      String answer = ask();
      if (answer.equals("q")) {
        break;
      }
      if (answer.equals("y")) {
        approvals.put(word.id(), new Approval(LocalDate.now(), fingerprint));
        files.writeApprovals(approvals);
        approved++;
      }
    }
    out.printf("%nApproved now: %d. Still waiting: %d.%n", approved, waiting.size() - approved);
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
