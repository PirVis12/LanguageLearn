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
  private final List<String> pictures = new ArrayList<>();

  @BeforeEach
  void setUp() throws IOException {
    content = new TestContent(dir).theme("one", "two", "three");
  }

  @Test
  void onlyWordsAnsweredWithYesAreApproved() throws IOException {
    run("y\nn\nn\n");

    assertThat(content.files().readApprovals()).containsOnlyKeys("one");
    assertThat(content.files().isApproved(content.word("one"), content.files().readApprovals()))
        .isTrue();
  }

  @Test
  void quittingKeepsWhatWasApproved() throws IOException {
    run("y\nq\n");

    assertThat(content.files().readApprovals()).containsOnlyKeys("one");
  }

  @Test
  void anUnknownAnswerIsAskedAgain() throws IOException {
    run("what\ny\nq\n");

    assertThat(pictures).containsExactly("one.jpg", "two.jpg");
    assertThat(content.files().readApprovals()).containsOnlyKeys("one");
  }

  @Test
  void aHintIsAskedAboutOnItsOwn() throws IOException {
    content.hint("one", "tamil-hint").approve("one", "two", "three");

    assertThat(run("y\n")).contains("tamil-hint", "latin-hint", "tamil-one");
    assertThat(content.files().readApprovals()).containsKey("one/hint");
    assertThat(run("")).contains("Still waiting: 0");
  }

  private String run(String answers) throws IOException {
    var output = new ByteArrayOutputStream();
    new ApproveCommand(
            content.files(),
            new BufferedReader(new StringReader(answers)),
            new PrintStream(output),
            picture -> pictures.add(picture.getFileName().toString()))
        .run();
    return output.toString();
  }
}
