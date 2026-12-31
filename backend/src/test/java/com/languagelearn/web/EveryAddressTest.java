package com.languagelearn.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.languagelearn.TestcontainersConfiguration;
import com.languagelearn.account.AccountService;
import com.languagelearn.content.TestContent;
import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.web.servlet.mvc.method.annotation.RequestMappingHandlerMapping;

/** What must be true for all addresses. It finds them itself, so a new one cannot be forgotten. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
@ExtendWith(OutputCaptureExtension.class)
class EveryAddressTest {
  /** Works without login. Think twice before adding anything here. */
  private static final Set<String> PUBLIC =
      Set.of(
          "GET /api/themes",
          "GET /api/lessons/{id}",
          "GET /api/credits",
          "GET /api/account",
          "POST /api/account");

  /** Needs login, with a body that is accepted. */
  private static final Map<String, String> PRIVATE =
      Map.ofEntries(
          Map.entry("GET /api/account/data", ""),
          Map.entry("PUT /api/account/password", "{}"),
          Map.entry("POST /api/account/delete", "{}"),
          Map.entry("GET /api/children", ""),
          Map.entry("POST /api/children", "{\"nickname\": \"Wave\", \"animal\": \"cat\"}"),
          Map.entry("PUT /api/children/{id}", "{\"nickname\": \"Wave\", \"animal\": \"cat\"}"),
          Map.entry("DELETE /api/children/{id}", ""),
          Map.entry("GET /api/children/{id}/results", ""),
          Map.entry(
              "POST /api/children/{id}/results",
              "[{\"track\": \"read\", \"lessonId\": \"food-1\", \"stars\": 3,"
                  + " \"finishedOn\": \"2026-01-09\"}]"),
          Map.entry("DELETE /api/children/{id}/results", ""),
          Map.entry("GET /api/children/classrooms", ""),
          Map.entry("PUT /api/children/{id}/classroom", "{\"code\": \"ABCDEFGH\"}"),
          Map.entry("DELETE /api/children/{id}/classroom", ""),
          Map.entry("GET /api/classrooms", ""),
          Map.entry("POST /api/classrooms", "{\"name\": \"Stolen\"}"),
          Map.entry("POST /api/classrooms/find", "{\"code\": \"ABCDEFGH\"}"),
          Map.entry("PUT /api/classrooms/{classroom}", "{\"name\": \"Stolen\"}"),
          Map.entry("DELETE /api/classrooms/{classroom}", ""),
          Map.entry("POST /api/classrooms/{classroom}/code", ""),
          Map.entry("GET /api/classrooms/{classroom}/results", ""),
          Map.entry("PUT /api/classrooms/{classroom}/pupils/{id}", ""),
          Map.entry("DELETE /api/classrooms/{classroom}/pupils/{id}", ""));

  @TempDir static Path dir;

  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate jdbc;
  @Autowired AccountService accounts;

  @Autowired
  @Qualifier("requestMappingHandlerMapping")
  RequestMappingHandlerMapping mappings;

  private long child;
  private long classroom;

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    registry.add("content.dir", () -> dir.toString());
  }

  @BeforeAll
  static void createContent() throws IOException {
    new TestContent(dir).theme("one", "two", "three").approve("one", "two", "three");
  }

  @BeforeEach
  void aChildOfTheParent() {
    jdbc.update("delete from account");
    for (String username : List.of("parent", "teacher", "stranger")) {
      jdbc.update(
          "insert into account (username, password_hash, created_at) values (?, 'x', now())",
          username);
    }
    jdbc.update(
        "insert into child (account_id, nickname, animal)"
            + " select id, 'Sunny', 'owl' from account where username = 'parent'");
    child = jdbc.queryForObject("select id from child", Long.class);
    jdbc.update("insert into lesson_result values (?, 'read', 'food-1', 1, '2026-01-02')", child);
    jdbc.update(
        "insert into classroom (account_id, name, code, created_at)"
            + " select id, 'Class', 'ABCDEFGH', now() from account where username = 'teacher'");
    classroom = jdbc.queryForObject("select id from classroom", Long.class);
    jdbc.update("insert into pupil values (?, ?, false)", child, classroom);
  }

  @Test
  void everyAddressIsListedHere() {
    var found = new TreeSet<String>();
    mappings
        .getHandlerMethods()
        .forEach((mapping, method) -> {
          if (!method.getBeanType().getPackageName().startsWith("com.languagelearn")) return;
          assertThat(mapping.getMethodsCondition().getMethods()).as("" + method).isNotEmpty();
          for (var verb : mapping.getMethodsCondition().getMethods()) {
            mapping.getPatternValues().forEach(path -> found.add(verb + " " + path));
          }
        });

    var listed = new TreeSet<>(PUBLIC);
    listed.addAll(PRIVATE.keySet());
    assertThat(found).isEqualTo(listed);
  }

  @Test
  void nothingPrivateWorksWithoutLogin() throws Exception {
    for (String address : PRIVATE.keySet()) {
      mvc.perform(to(address, child, classroom).with(csrf())).andExpect(status().isUnauthorized());
    }
    assertNothingChanged();
  }

  @Test
  void nothingCanBeChangedFromAnotherSite() throws Exception {
    var changing = new ArrayList<>(PRIVATE.keySet());
    changing.addAll(PUBLIC);
    changing.removeIf(address -> address.startsWith("GET"));
    changing.addAll(List.of("POST /api/login", "POST /api/logout"));
    for (String address : changing) {
      mvc.perform(to(address, child, classroom).with(user(accounts.findUser("parent"))))
          .andExpect(status().isForbidden());
    }
    assertNothingChanged();
  }

  @Test
  void aChildOfAnotherAccountCannotBeReached() throws Exception {
    for (String address : PRIVATE.keySet()) {
      if (!address.contains("{")) continue;
      long[][] ids = {
        {child, classroom},
        {child + 1, classroom + 1},
        {child, classroom + 1},
        {0, 0},
        {-1, -1},
        {Long.MAX_VALUE, Long.MAX_VALUE}
      };
      for (long[] id : ids) {
        String answer =
            mvc.perform(
                    to(address, id[0], id[1])
                        .with(user(accounts.findUser("stranger")))
                        .with(csrf()))
                .andExpect(status().isNotFound())
                .andReturn()
                .getResponse()
                .getContentAsString();
        assertThat(answer).doesNotContain("Sunny", "Class\"");
      }
    }
    assertNothingChanged();
  }

  /** Being a teacher or a parent gives access to nothing more than the classroom needs. */
  @Test
  void aTeacherAndAParentReachOnlyTheirOwn() throws Exception {
    for (String address : PRIVATE.keySet()) {
      if (!address.contains("{")) continue;
      String other = address.contains("{classroom}") ? "parent" : "teacher";
      mvc.perform(to(address, child, classroom).with(user(accounts.findUser(other))).with(csrf()))
          .andExpect(status().isNotFound());
    }
    assertNothingChanged();
  }

  /** Such a login can be in a request that has already passed the check of the login. */
  @Test
  void theUsernameOfADeletedAccountGivesNoAccessToTheNextOne() throws Exception {
    var before = accounts.findUser("stranger");
    jdbc.update("delete from account where username = 'stranger'");
    jdbc.update("update account set username = 'stranger' where username = 'parent'");

    for (String address : PRIVATE.keySet()) {
      mvc.perform(to(address, child, classroom).with(user(before)).with(csrf()))
          .andExpect(status().isUnauthorized());
    }
    assertNothingChanged();
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      value = {
        "GET | /api/children/abc/results | ",
        "GET | /api/children/99999999999999999999/results | ",
        "POST | /api/children | {\"nickname\": \"Secretname",
        "POST | /api/children | {\"nickname\": {\"a\": \"Secretname\"}}",
        "POST | /api/children | [\"Secretname\"]",
        "POST | /api/account | {\"password\": \"Secretname\", \"username\": [1]}",
        "PATCH | /api/children | {}",
        "GET | /api/nothing | ",
        "GET | /api/lessons/%27%20or%201=1 | ",
      })
  void errorsShowNoInternals(String method, String path, String body, CapturedOutput log)
      throws Exception {
    var answer =
        mvc.perform(
                request(HttpMethod.valueOf(method), java.net.URI.create(path))
                    .with(user(accounts.findUser("parent")))
                    .with(csrf())
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(body == null ? "" : body))
            .andExpect(status().is4xxClientError())
            .andReturn()
            .getResponse()
            .getContentAsString();

    assertThat(answer)
        .doesNotContainIgnoringCase("languagelearn", "exception", "java", "jackson", "sql")
        .doesNotContain("Secretname");
    assertThat(log.getAll()).doesNotContain("Secretname");
  }

  @Test
  void aFailingDatabaseShowsAndLogsNothingPrivate(CapturedOutput log) throws Exception {
    var parent = accounts.findUser("parent");
    jdbc.execute("rename table child to child_away");
    try {
      String answer =
          mvc.perform(
                  request(HttpMethod.POST, "/api/children")
                      .with(user(parent))
                      .with(csrf())
                      .contentType(MediaType.APPLICATION_JSON)
                      .content("{\"nickname\": \"Secretname\", \"animal\": \"cat\"}"))
              .andExpect(status().isInternalServerError())
              .andReturn()
              .getResponse()
              .getContentAsString();
      assertThat(answer)
          .contains("Something went wrong")
          .doesNotContainIgnoringCase("child_away", "sql", "exception", "insert", "Secretname");
    } finally {
      jdbc.execute("rename table child_away to child");
    }
    assertThat(log.getAll()).contains("Unexpected error").doesNotContain("Secretname");
  }

  @Test
  void answersHaveSecurityHeaders() throws Exception {
    for (String path : List.of("/api/themes", "/api/children", "/media/pictures/one.jpg")) {
      mvc.perform(request(HttpMethod.GET, path))
          .andExpect(
              header()
                  .string("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'"))
          .andExpect(header().string("X-Content-Type-Options", "nosniff"))
          .andExpect(header().string("X-Frame-Options", "DENY"))
          .andExpect(header().string("Referrer-Policy", "no-referrer"));
    }
  }

  private static MockHttpServletRequestBuilder to(String address, long id, long classroom) {
    String[] parts = address.split(" ");
    String path =
        parts[1]
            .replace("{id}", String.valueOf(id))
            .replace("{child}", String.valueOf(id))
            .replace("{classroom}", String.valueOf(classroom));
    return request(HttpMethod.valueOf(parts[0]), path)
        .contentType(MediaType.APPLICATION_JSON)
        .content(PRIVATE.getOrDefault(address, "{}"));
  }

  private void assertNothingChanged() {
    assertThat(jdbc.queryForList("select concat(nickname, animal) from child", String.class))
        .containsExactly("Sunnyowl");
    assertThat(jdbc.queryForList("select stars from lesson_result", Integer.class))
        .containsExactly(1);
    assertThat(jdbc.queryForList("select concat(name, code) from classroom", String.class))
        .containsExactly("ClassABCDEFGH");
    assertThat(jdbc.queryForList("select accepted from pupil", Boolean.class))
        .containsExactly(false);
  }
}
