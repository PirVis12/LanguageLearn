package com.languagelearn.lesson;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.languagelearn.TestcontainersConfiguration;
import com.languagelearn.content.ContentImporter;
import com.languagelearn.content.ContentProperties;
import com.languagelearn.content.TestContent;
import java.io.IOException;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.support.TransactionTemplate;

/** From the content folder, through a real MySQL, to the JSON the frontend reads. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class LessonApiTest {
  @TempDir static Path dir;

  @Autowired MockMvc mvc;
  @Autowired ThemeRepository themes;
  @Autowired TransactionTemplate transaction;

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    registry.add("content.dir", () -> dir.toString());
  }

  @BeforeAll
  static void createContent() throws IOException {
    new TestContent(dir)
        .theme("one", "two", "three", "four", "five")
        .recording("one", "two", "three", "four")
        .placeholder("five")
        .approve("one", "two", "three");
  }

  @BeforeEach
  void importApprovedOnly() {
    importContent(false);
  }

  @Test
  void themesListTheirLessons() throws Exception {
    mvc.perform(get("/api/themes"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].id").value("food"))
        .andExpect(jsonPath("$[0].name.nb").value("Mat"))
        .andExpect(jsonPath("$[0].pictureUrl").value("/media/pictures/one.jpg"))
        .andExpect(jsonPath("$[0].lessonIds", contains("food-1")));
  }

  @Test
  void aLessonContainsOnlyApprovedWordsInOrder() throws Exception {
    mvc.perform(get("/api/lessons/food-1"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.words[*].id", contains("one", "two", "three")))
        .andExpect(jsonPath("$.words[0].tamil").value("tamil-one"))
        .andExpect(jsonPath("$.words[0].meaning.en").value("en-one"))
        .andExpect(jsonPath("$.words[0].audioUrl").value("/media/audio/one.mp3"))
        .andExpect(jsonPath("$.words[0].approved").value(true));
  }

  @Test
  void developmentShowsUnapprovedWordsAndMarksThem() throws Exception {
    importContent(true);

    mvc.perform(get("/api/lessons/food-1"))
        .andExpect(jsonPath("$.words", hasSize(5)))
        .andExpect(jsonPath("$.words[3].approved").value(false))
        .andExpect(jsonPath("$.words[4].audioUrl").value("/media/audio-placeholder/five.mp3"));
  }

  @Test
  void anUnknownLessonIsNotFound() throws Exception {
    mvc.perform(get("/api/lessons/nope"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.detail").value("No lesson with id nope"));
  }

  @Test
  void onlyPicturesAndRecordingsAreServed() throws Exception {
    mvc.perform(get("/media/audio/one.mp3")).andExpect(status().isOk());
    mvc.perform(get("/media/pictures/one.jpg")).andExpect(status().isOk());
    mvc.perform(get("/media/audio-placeholder/five.mp3")).andExpect(status().isNotFound());
    mvc.perform(get("/media/approvals.json")).andExpect(status().isNotFound());
  }

  @Test
  void theApiDoesNotAcceptData() throws Exception {
    mvc.perform(post("/api/themes")).andExpect(status().isMethodNotAllowed());
  }

  private void importContent(boolean showUnapproved) {
    var importer = new ContentImporter(new ContentProperties(dir, showUnapproved), themes);
    transaction.executeWithoutResult(status -> importer.run(null));
  }
}
