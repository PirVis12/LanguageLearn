package com.languagelearn.content;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.BufferedReader;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.PrintStream;
import java.io.StringReader;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class ApproveCommandTest {
  @TempDir Path dir;
  private TestContent content;
  private final List<String> sounds = new ArrayList<>();

  @BeforeEach
  void setUp() throws IOException {
    content = new TestContent(dir).theme("one", "two", "three").recording("one", "two");
  }

  @Test
  void onlyWordsAnsweredWithYesAreApproved() throws IOException {
    run("y\nn\n");

    assertThat(content.files().readApprovals()).containsOnlyKeys("one");
    assertThat(content.files().isApproved(content.word("one"), content.files().readApprovals()))
        .isTrue();
  }

  @Test
  void aWordWithoutARecordingCannotBeApproved() throws IOException {
    content.placeholder("three");

    String output = run("y\ny\ny\n");

    assertThat(content.files().readApprovals()).containsOnlyKeys("one", "two");
    assertThat(output).contains("Skipped: no recording yet. Add content/audio/three.mp3");
  }

  @Test
  void quittingKeepsWhatWasApproved() throws IOException {
    run("y\nq\n");

    assertThat(content.files().readApprovals()).containsOnlyKeys("one");
  }

  @Test
  void theSoundCanBePlayedAgainAndUnknownAnswersAreAskedAgain() throws IOException {
    run("r\nwhat\ny\nq\n");

    assertThat(sounds).containsExactly("one.mp3", "one.mp3", "two.mp3");
    assertThat(content.files().readApprovals()).containsOnlyKeys("one");
  }

  private String run(String answers) throws IOException {
    var output = new ByteArrayOutputStream();
    new ApproveCommand(
            content.files(),
            new BufferedReader(new StringReader(answers)),
            new PrintStream(output),
            picture -> {},
            sound -> sounds.add(sound.getFileName().toString()))
        .run();
    return output.toString();
  }
}
