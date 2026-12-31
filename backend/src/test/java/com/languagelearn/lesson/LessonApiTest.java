package com.languagelearn.lesson;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.languagelearn.TestcontainersConfiguration;
import com.languagelearn.account.AccountService;
import com.languagelearn.content.ContentImporter;
import com.languagelearn.content.ContentProperties;
import com.languagelearn.content.TestContent;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.userdetails.UserDetails;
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
  @Autowired AccountService accounts;
  @Autowired JdbcTemplate jdbc;
  @Autowired TransactionTemplate transaction;

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    registry.add("content.dir", () -> dir.toString());
  }

  @BeforeAll
  static void createContent() throws IOException {
    new TestContent(dir)
        .theme("one", "two", "three", "four", "five")
        .hint("one", "tamil-hint")
        .hint("two", "unapproved-hint")
        .approve("one", "two", "three")
        .approveHint("one");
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
        .andExpect(jsonPath("$[0].lessons[*].id", contains("food-1")))
        .andExpect(jsonPath("$[0].lessons[0].pictureUrl").value("/media/pictures/one.jpg"));
  }

  @Test
  void aLessonContainsOnlyApprovedWordsInOrder() throws Exception {
    mvc.perform(get("/api/lessons/food-1"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.themeId").value("food"))
        .andExpect(jsonPath("$.words[*].id", contains("one", "two", "three")))
        .andExpect(jsonPath("$.words[0].tamil").value("tamil-one"))
        .andExpect(jsonPath("$.words[0].meaning.en").value("en-one"))
        .andExpect(jsonPath("$.words[0].approved").value(true));
  }

  @Test
  void aLessonHasTheApprovedWordsOfTheLessonsBeforeIt(@TempDir Path other) throws Exception {
    String[] all = {"one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"};
    new TestContent(other)
        .theme(all)
        .approve("one", "two", "three", "four", "five", "six", "eight", "nine", "ten");
    // Three words in the first lesson, four in the second, and the rest in the next theme.
    Path file = other.resolve("themes/food.json");
    String json = Files.readString(file);
    int second = json.indexOf("{\"id\": \"four\"");
    int third = json.indexOf("{\"id\": \"eight\"");
    Files.writeString(
        file,
        json.substring(0, json.lastIndexOf(",", second))
            + "]}, {\"id\": \"food-2\", \"words\": ["
            + json.substring(second, json.lastIndexOf(",", third))
            + "]}]}");
    Files.writeString(
        other.resolve("themes/animals.json"),
        """
        {"id": "animals", "position": 2, "name": {"nb": "Dyr", "en": "Animals"},
         "picture": "eight.jpg", "lessons": [{"id": "animals-1", "words": [
        """
            + json.substring(third));
    importContent(other, false);

    mvc.perform(get("/api/lessons/animals-1"))
        .andExpect(jsonPath("$.words[*].id", contains("eight", "nine", "ten")))
        .andExpect(jsonPath("$.earlier", hasSize(2)))
        .andExpect(jsonPath("$.earlier[0][*].id", contains("one", "two", "three")))
        .andExpect(jsonPath("$.earlier[1][*].id", contains("four", "five", "six")));
    mvc.perform(get("/api/lessons/food-2")).andExpect(jsonPath("$.earlier", hasSize(1)));
    mvc.perform(get("/api/lessons/food-1")).andExpect(jsonPath("$.earlier", hasSize(0)));
  }

  @Test
  void onlyApprovedHintsAreSent() throws Exception {
    mvc.perform(get("/api/lessons/food-1"))
        .andExpect(jsonPath("$.words[0].hint.tamil").value("tamil-hint"))
        .andExpect(jsonPath("$.words[0].hint.latin").value("latin-hint"))
        .andExpect(jsonPath("$.words[0].hint.approved").value(true))
        .andExpect(jsonPath("$.words[1].hint").value(nullValue()))
        .andExpect(jsonPath("$.words[2].hint").value(nullValue()));

    importContent(true);
    mvc.perform(get("/api/lessons/food-1"))
        .andExpect(jsonPath("$.words[1].hint.tamil").value("unapproved-hint"))
        .andExpect(jsonPath("$.words[1].hint.approved").value(false));
  }

  @Test
  void developmentShowsUnapprovedWordsAndMarksThem() throws Exception {
    importContent(true);

    mvc.perform(get("/api/lessons/food-1"))
        .andExpect(jsonPath("$.words", hasSize(5)))
        .andExpect(jsonPath("$.words[2].approved").value(true))
        .andExpect(jsonPath("$.words[3].approved").value(false));
  }

  @Test
  void creditsListTheApprovedPhotosAndNotTheDrawings() throws Exception {
    mvc.perform(get("/api/credits"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$[*].wordId", contains("one", "two")))
        .andExpect(jsonPath("$[0].meaning.nb").value("nb-one"))
        .andExpect(jsonPath("$[0].pictureUrl").value("/media/pictures/one.jpg"))
        .andExpect(jsonPath("$[0].source").value("https://example.org/one"))
        .andExpect(jsonPath("$[0].author").value("author-one"))
        .andExpect(jsonPath("$[0].licence").value("CC BY 4.0"))
        .andExpect(
            jsonPath("$[0].licenceUrl").value("https://creativecommons.org/licenses/by/4.0/"))
        .andExpect(jsonPath("$[0].cropped").value(true))
        .andExpect(jsonPath("$[1].licenceUrl").value(nullValue()))
        .andExpect(jsonPath("$[1].cropped").value(false));
  }

  @Test
  void aThemeDoesNotShowThePictureOfAnUnapprovedWord(@TempDir Path other) throws Exception {
    new TestContent(other).theme("one", "two", "three", "four").approve("two", "three", "four");
    importContent(other, false);

    mvc.perform(get("/api/themes"))
        .andExpect(jsonPath("$[0].pictureUrl").value("/media/pictures/two.jpg"));
  }

  @Test
  void anUnknownLessonIsNotFound() throws Exception {
    mvc.perform(get("/api/lessons/nope"))
        .andExpect(status().isNotFound())
        .andExpect(jsonPath("$.detail").value("No lesson with id nope"));
  }

  @Test
  void onlyPicturesAreServed() throws Exception {
    mvc.perform(get("/media/pictures/one.jpg")).andExpect(status().isOk());
    // Not even to somebody who is logged in.
    mvc.perform(get("/media/approvals.json").with(user(parent()))).andExpect(status().isNotFound());
  }

  @Test
  void theApiDoesNotAcceptData() throws Exception {
    mvc.perform(post("/api/themes").with(user(parent())).with(csrf()))
        .andExpect(status().isMethodNotAllowed());
  }

  private UserDetails parent() {
    jdbc.update(
        "insert ignore into account (username, password_hash, created_at)"
            + " values ('parent', 'x', now())");
    return accounts.findUser("parent");
  }

  private void importContent(boolean showUnapproved) {
    importContent(dir, showUnapproved);
  }

  private void importContent(Path dir, boolean showUnapproved) {
    var importer = new ContentImporter(new ContentProperties(dir, showUnapproved), themes);
    transaction.executeWithoutResult(status -> importer.afterSingletonsInstantiated());
  }
}
