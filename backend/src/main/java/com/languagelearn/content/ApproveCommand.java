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
  /** Shows a picture or plays a sound to the reviewer. */
  interface Viewer {
    void open(Path file) throws IOException;
  }

  private final ContentFiles files;
  private final BufferedReader in;
  private final PrintStream out;
  private final Viewer pictures;
  private final Viewer sounds;

  ApproveCommand(
      ContentFiles files, BufferedReader in, PrintStream out, Viewer pictures, Viewer sounds) {
    this.files = files;
    this.in = in;
    this.out = out;
    this.pictures = pictures;
    this.sounds = sounds;
  }

  public static void main(String[] args) throws IOException {
    var in = new BufferedReader(new InputStreamReader(System.in, StandardCharsets.UTF_8));
    var out = new PrintStream(System.out, true, StandardCharsets.UTF_8);
    new ApproveCommand(
            new ContentFiles(Path.of(args[0])),
            in,
            out,
            picture -> start("open", picture),
            sound -> start("afplay", sound))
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
      var recording = files.recording(word);
      if (recording.isEmpty()) {
        out.printf("  Skipped: no recording yet. Add content/audio/%s.mp3%n", word.id());
        continue;
      }
      // Taken before the reviewer looks, so a file changed meanwhile is not approved by accident.
      String fingerprint = files.fingerprint(word).orElseThrow();
      pictures.open(files.picture(word.picture().file()));
      sounds.open(recording.get());
      String answer = ask(recording.get());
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

  private String ask(Path recording) throws IOException {
    while (true) {
      out.print("  Is everything correct? y = yes, n = no, r = play again, q = quit: ");
      String line = in.readLine();
      String answer = line == null ? "q" : line.strip().toLowerCase();
      switch (answer) {
        case "y", "n", "q" -> {
          return answer;
        }
        case "r" -> sounds.open(recording);
        default -> out.println("  Please answer y, n, r or q.");
      }
    }
  }

  private static void start(String program, Path file) throws IOException {
    new ProcessBuilder(program, file.toString()).start();
  }
}
