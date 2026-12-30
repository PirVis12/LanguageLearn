package com.languagelearn.child;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.languagelearn.TestcontainersConfiguration;
import com.languagelearn.account.AccountService;
import com.languagelearn.content.ContentImporter;
import com.languagelearn.content.TestContent;
import java.io.IOException;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ChildApiTest {
  private static final String RESULTS =
      """
      [{"track": "read", "lessonId": "food-1", "stars": 2, "finishedOn": "2026-01-02"}]
      """;

  @TempDir static Path dir;

  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate jdbc;
  @Autowired ContentImporter importer;
  @Autowired AccountService accounts;

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    registry.add("content.dir", () -> dir.toString());
  }

  @BeforeAll
  static void createContent() throws IOException {
    new TestContent(dir).theme("one", "two", "three").approve("one", "two", "three");
  }

  @BeforeEach
  void twoAccounts() {
    jdbc.update("delete from account");
    for (String username : new String[] {"parent", "stranger"}) {
      jdbc.update(
          "insert into account (username, password_hash, created_at) values (?, 'x', now())",
          username);
    }
  }

  @Test
  void aParentAddsRenamesAndRemovesChildren() throws Exception {
    long id = add("Sunny", "owl");
    add("Leaf", "cat");
    call("PUT", "/api/children/" + id, child(" Wave ", "fish"))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.nickname").value("Wave"));

    call("GET", "/api/children", null)
        .andExpect(jsonPath("$[*].nickname", contains("Wave", "Leaf")))
        .andExpect(jsonPath("$[*].animal", contains("fish", "cat")));

    call("DELETE", "/api/children/" + id, null).andExpect(status().isNoContent());
    call("GET", "/api/children", null).andExpect(jsonPath("$[*].nickname", contains("Leaf")));
  }

  @Test
  void anAnimalBelongsToOneChildInTheFamily() throws Exception {
    long id = add("Sunny", "owl");
    long other = add("Leaf", "cat");

    call("POST", "/api/children", child("Wave", "owl")).andExpect(status().isConflict());
    call("PUT", "/api/children/" + other, child("Leaf", "owl")).andExpect(status().isConflict());
    call("PUT", "/api/children/" + id, child("Moon", "owl")).andExpect(status().isOk());
    as("stranger", "POST", "/api/children", child("Rain", "owl")).andExpect(status().isCreated());
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "{}",
        "{\"nickname\": \"  \", \"animal\": \"owl\"}",
        "{\"nickname\": \"a name with 21 letters\", \"animal\": \"owl\"}",
        "{\"nickname\": \"two\\nlines\", \"animal\": \"owl\"}",
        "{\"nickname\": \"Sunny\", \"animal\": \"dragon\"}",
        "{\"nickname\": \"Sunny\"}",
      })
  void aChildThatDoesNotFollowTheRulesIsRefused(String body) throws Exception {
    call("POST", "/api/children", body).andExpect(status().isBadRequest());
  }

  @Test
  void starsNeverGoDownAndEachMapHasItsOwn() throws Exception {
    String results = "/api/children/" + add("Sunny", "owl") + "/results";
    call("POST", results, result("read", "food-1", 3, "2026-01-02"))
        .andExpect(status().isNoContent());
    call("POST", results, result("read", "food-1", 1, "2026-01-05"))
        .andExpect(status().isNoContent());
    call("POST", results, result("write", "food-1", 1, "2026-01-03"))
        .andExpect(status().isNoContent());

    call("GET", results, null)
        .andExpect(jsonPath("$", hasSize(2)))
        .andExpect(jsonPath("$[?(@.track == 'read')].stars", contains(3)))
        .andExpect(jsonPath("$[?(@.track == 'read')].finishedOn", contains("2026-01-05")))
        .andExpect(jsonPath("$[?(@.track == 'write')].stars", contains(1)));
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "[{}]",
        "[null]",
        "[{\"track\": \"read\", \"lessonId\": \"food-1\", \"stars\": 4, \"finishedOn\": \"2026-01-02\"}]",
        "[{\"track\": \"read\", \"lessonId\": \"food-1\", \"stars\": 0, \"finishedOn\": \"2026-01-02\"}]",
        "[{\"track\": \"read\", \"lessonId\": \"<b>\", \"stars\": 1, \"finishedOn\": \"2026-01-02\"}]",
        "[{\"track\": \"\", \"lessonId\": \"food-1\", \"stars\": 1, \"finishedOn\": \"2026-01-02\"}]",
        "[{\"track\": \"read\", \"lessonId\": \"food-1\", \"stars\": 1, \"finishedOn\": \"soon\"}]",
      })
  void aResultThatDoesNotFollowTheRulesIsRefused(String body) throws Exception {
    long id = add("Sunny", "owl");

    call("POST", "/api/children/" + id + "/results", body).andExpect(status().isBadRequest());
  }

  @Test
  void starsAreKeptWhenTheLessonsAreLoadedAgainOrHidden() throws Exception {
    String results = "/api/children/" + add("Sunny", "owl") + "/results";
    call("POST", results, RESULTS);
    call("POST", results, result("read", "hidden-1", 2, "2026-01-02"))
        .andExpect(status().isNoContent());

    importer.afterSingletonsInstantiated();

    call("GET", results, null).andExpect(jsonPath("$", hasSize(2)));
  }

  @Test
  void deletingTheProgressOnlyAffectsOneChild() throws Exception {
    long sunny = add("Sunny", "owl");
    long leaf = add("Leaf", "cat");
    for (long id : new long[] {sunny, leaf})
      call("POST", "/api/children/" + id + "/results", RESULTS);

    call("DELETE", "/api/children/" + sunny + "/results", null).andExpect(status().isNoContent());

    call("GET", "/api/children/" + sunny + "/results", null).andExpect(jsonPath("$", hasSize(0)));
    call("GET", "/api/children/" + leaf + "/results", null).andExpect(jsonPath("$", hasSize(1)));
  }

  @Test
  void anotherAccountCannotReadOrChangeAChild() throws Exception {
    long id = add("Sunny", "owl");
    call("POST", "/api/children/" + id + "/results", RESULTS);

    for (List<String> address : addressesOf(id)) {
      String unknown = address.get(1).replace("/" + id, "/999999");
      var refused = as("stranger", address.get(0), address.get(1), address.get(2));
      var missing = as("stranger", address.get(0), unknown, address.get(2));
      // The same answer as for a child that does not exist.
      refused.andExpect(status().isNotFound());
      missing.andExpect(status().isNotFound());
      assertThat(refused.andReturn().getResponse().getContentAsString())
          .doesNotContain("Sunny")
          .isEqualTo(
              missing.andReturn().getResponse().getContentAsString().replace("999999", "" + id));
    }
    as("stranger", "GET", "/api/children", null).andExpect(content().json("[]"));

    call("GET", "/api/children", null).andExpect(jsonPath("$[0].nickname").value("Sunny"));
    call("GET", "/api/children/" + id + "/results", null)
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].stars").value(2));
  }

  @Test
  void nothingWorksWithoutLoginOrWithoutTheToken() throws Exception {
    long id = add("Sunny", "owl");
    var addresses = new java.util.ArrayList<>(addressesOf(id));
    addresses.add(List.of("GET", "/api/children", ""));
    addresses.add(List.of("POST", "/api/children", child("Wave", "cat")));

    for (List<String> address : addresses) {
      var request =
          request(HttpMethod.valueOf(address.get(0)), address.get(1))
              .contentType(MediaType.APPLICATION_JSON)
              .content(address.get(2));
      mvc.perform(request.with(csrf())).andExpect(status().isUnauthorized());
      if (!address.get(0).equals("GET")) {
        mvc.perform(
                request(HttpMethod.valueOf(address.get(0)), address.get(1))
                    .with(user(accounts.findUser("parent")))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(address.get(2)))
            .andExpect(status().isForbidden());
      }
    }
    assertThat(jdbc.queryForObject("select count(*) from child", Integer.class)).isOne();
  }

  /** Every address about one child. */
  private static List<List<String>> addressesOf(long id) {
    String path = "/api/children/" + id;
    return List.of(
        List.of("PUT", path, child("Stolen", "crab")),
        List.of("DELETE", path, ""),
        List.of("GET", path + "/results", ""),
        List.of("POST", path + "/results", result("read", "food-1", 3, "2026-01-09")),
        List.of("DELETE", path + "/results", ""));
  }

  private long add(String nickname, String animal) throws Exception {
    String body =
        call("POST", "/api/children", child(nickname, animal))
            .andExpect(status().isCreated())
            .andReturn()
            .getResponse()
            .getContentAsString();
    return JsonPath.<Integer>read(body, "$.id");
  }

  private ResultActions call(String method, String path, String body) throws Exception {
    return as("parent", method, path, body);
  }

  private ResultActions as(String username, String method, String path, String body)
      throws Exception {
    var request =
        request(HttpMethod.valueOf(method), path)
            .with(user(accounts.findUser(username)))
            .with(csrf());
    if (body != null) request.contentType(MediaType.APPLICATION_JSON).content(body);
    return mvc.perform(request);
  }

  private static String child(String nickname, String animal) {
    return "{\"nickname\": \"%s\", \"animal\": \"%s\"}".formatted(nickname, animal);
  }

  private static String result(String track, String lessonId, int stars, String finishedOn) {
    return "[{\"track\": \"%s\", \"lessonId\": \"%s\", \"stars\": %d, \"finishedOn\": \"%s\"}]"
        .formatted(track, lessonId, stars, finishedOn);
  }
}
