package com.languagelearn.classroom;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import com.languagelearn.TestcontainersConfiguration;
import com.languagelearn.account.AccountService;
import com.languagelearn.content.TestContent;
import java.io.IOException;
import java.nio.file.Path;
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
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/** Who reaches which address is tested in EveryAddressTest. */
@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
class ClassroomApiTest {
  @TempDir static Path dir;

  @Autowired MockMvc mvc;
  @Autowired JdbcTemplate jdbc;
  @Autowired AccountService accounts;

  private long sunny;

  @DynamicPropertySource
  static void properties(DynamicPropertyRegistry registry) {
    registry.add("content.dir", () -> dir.toString());
  }

  @BeforeAll
  static void createContent() throws IOException {
    new TestContent(dir).theme("one", "two", "three").approve("one", "two", "three");
  }

  @BeforeEach
  void aTeacherAndAParent() {
    jdbc.update("delete from account");
    for (String username : new String[] {"teacher", "parent", "colleague"}) {
      jdbc.update(
          "insert into account (username, password_hash, created_at) values (?, 'x', now())",
          username);
    }
    sunny = child("parent", "Sunny", "owl");
    jdbc.update("insert into lesson_result values (?, 'read', 'food-1', 2, '2026-01-02')", sunny);
  }

  @Test
  void aParentAsksAndTheTeacherAccepts() throws Exception {
    String room = create("Class 1");
    String code = codeOf(room);

    // As it is shown and as people type it.
    String typed = code.substring(0, 4).toLowerCase() + " - " + code.substring(4);
    as("parent", "POST", "/api/classrooms/find", code(typed))
        .andExpect(status().isOk())
        .andExpect(content().json("{\"classroom\": \"Class 1\", \"teacher\": \"teacher\"}"));
    // Looking does not tell the teacher anything.
    as("teacher", "GET", "/api/classrooms", null).andExpect(jsonPath("$[0].pupils", hasSize(0)));

    ask("parent", sunny, code).andExpect(status().isNoContent());
    as("parent", "GET", "/api/children/classrooms", null)
        .andExpect(jsonPath("$", hasSize(1)))
        .andExpect(jsonPath("$[0].childId").value(sunny))
        .andExpect(jsonPath("$[0].classroom").value("Class 1"))
        .andExpect(jsonPath("$[0].teacher").value("teacher"))
        .andExpect(jsonPath("$[0].accepted").value(false));
    as("teacher", "GET", "/api/classrooms", null)
        .andExpect(jsonPath("$[0].pupils[0].nickname").value("Sunny"))
        .andExpect(jsonPath("$[0].pupils[0].animal").value("owl"))
        .andExpect(jsonPath("$[0].pupils[0].accepted").value(false));

    for (int twice = 0; twice < 2; twice++) {
      as("teacher", "PUT", pupil(room, sunny), null).andExpect(status().isNoContent());
    }
    as("parent", "GET", "/api/children/classrooms", null)
        .andExpect(jsonPath("$[0].accepted").value(true));
    as("colleague", "GET", "/api/classrooms", null).andExpect(content().json("[]"));
  }

  @Test
  void bothCanEndItAndTheStarsAreKept() throws Exception {
    String room = create("Class 1");
    ask("parent", sunny, codeOf(room));
    as("teacher", "PUT", pupil(room, sunny), null);

    as("parent", "DELETE", "/api/children/" + sunny + "/classroom", null)
        .andExpect(status().isNoContent());
    as("teacher", "GET", "/api/classrooms", null).andExpect(jsonPath("$[0].pupils", hasSize(0)));
    // The teacher has to accept again.
    ask("parent", sunny, codeOf(room)).andExpect(status().isNoContent());
    as("teacher", "GET", "/api/classrooms", null)
        .andExpect(jsonPath("$[0].pupils[0].accepted").value(false));

    as("teacher", "DELETE", pupil(room, sunny), null).andExpect(status().isNoContent());
    as("parent", "GET", "/api/children/classrooms", null).andExpect(content().json("[]"));
    ask("parent", sunny, codeOf(room));
    as("teacher", "DELETE", "/api/classrooms/" + idOf(room), null)
        .andExpect(status().isNoContent());
    as("parent", "GET", "/api/children/classrooms", null).andExpect(content().json("[]"));

    as("parent", "GET", "/api/children/" + sunny + "/results", null)
        .andExpect(jsonPath("$[0].stars").value(2));
  }

  @Test
  void theTeacherSeesTheStarsOnlyWhileThePupilIsAccepted() throws Exception {
    String room = create("Class 1");
    String results = "/api/classrooms/" + idOf(room) + "/results";
    long leaf = child("parent", "Leaf", "cat");
    jdbc.update("insert into lesson_result values (?, 'write', 'food-1', 3, '2026-01-02')", leaf);
    ask("parent", sunny, codeOf(room));
    ask("parent", leaf, codeOf(room));
    as("teacher", "GET", results, null).andExpect(content().json("[]", JsonCompareMode.STRICT));

    as("teacher", "PUT", pupil(room, sunny), null);
    // Strict, so that nothing more is ever sent, such as the date.
    String stars =
        "[{\"childId\": %d, \"track\": \"read\", \"lessonId\": \"food-1\", \"stars\": 2}]";
    as("teacher", "GET", results, null)
        .andExpect(content().json(stars.formatted(sunny), JsonCompareMode.STRICT));

    // Another classroom of the same teacher does not have them, and a colleague reaches nothing.
    String second = create("Class 2");
    as("teacher", "GET", "/api/classrooms/" + idOf(second) + "/results", null)
        .andExpect(content().json("[]", JsonCompareMode.STRICT));
    as("colleague", "GET", results, null).andExpect(status().isNotFound());

    as("parent", "DELETE", "/api/children/" + sunny + "/classroom", null);
    as("teacher", "GET", results, null).andExpect(content().json("[]", JsonCompareMode.STRICT));
    // Asking again does not bring the stars back before the teacher has accepted again.
    ask("parent", sunny, codeOf(room));
    as("teacher", "GET", results, null).andExpect(content().json("[]", JsonCompareMode.STRICT));
  }

  @Test
  void aChildIsInOneClassroom() throws Exception {
    ask("parent", sunny, codeOf(create("Class 1")));
    String other = codeOf(create("Class 2"));

    ask("parent", sunny, other).andExpect(status().isConflict());

    ask("parent", child("parent", "Leaf", "cat"), other).andExpect(status().isNoContent());
    as("parent", "GET", "/api/children/classrooms", null)
        .andExpect(jsonPath("$[*].classroom", contains("Class 1", "Class 2")));
  }

  @Test
  void aNewCodeReplacesTheOldOneAndKeepsThePupils() throws Exception {
    String room = create("Class 1");
    ask("parent", sunny, codeOf(room));

    String body = bodyOf(as("teacher", "POST", "/api/classrooms/" + idOf(room) + "/code", null));
    String code = JsonPath.read(body, "$.code");

    assertThat(code).matches("[A-HJKMNP-Z2-9]{8}").isNotEqualTo(codeOf(room));
    as("parent", "POST", "/api/classrooms/find", code(codeOf(room)))
        .andExpect(status().isNotFound());
    as("parent", "POST", "/api/classrooms/find", code(code)).andExpect(status().isOk());
    as("teacher", "GET", "/api/classrooms", null).andExpect(jsonPath("$[0].pupils", hasSize(1)));
  }

  @Test
  void guessingCodesHasToWaitAlsoForSomebodyWhoKnowsOne() throws Exception {
    String known = codeOf(create("Class 1"));

    for (int guess = 0; guess < 5; guess++) {
      as("parent", "POST", "/api/classrooms/find", code("AAAAAAA" + (guess + 2)))
          .andExpect(status().isNotFound());
      if (guess < 4) {
        as("parent", "POST", "/api/classrooms/find", code(known)).andExpect(status().isOk());
      }
    }

    as("parent", "POST", "/api/classrooms/find", code(known))
        .andExpect(status().isTooManyRequests())
        .andExpect(header().exists("Retry-After"));
    ask("parent", sunny, known).andExpect(status().isTooManyRequests());
    // Others do not have to wait.
    as("colleague", "POST", "/api/classrooms/find", code(known)).andExpect(status().isOk());
  }

  @Test
  void aFamilyWithManyChildrenDoesNotHaveToWait() throws Exception {
    String code = codeOf(create("Class 1"));
    for (String animal : new String[] {"cat", "fish", "crab", "monkey", "parrot", "turtle"}) {
      as("parent", "POST", "/api/classrooms/find", code(code)).andExpect(status().isOk());
      ask("parent", child("parent", "Leaf", animal), code).andExpect(status().isNoContent());
    }
  }

  @ParameterizedTest
  @ValueSource(
      strings = {"{}", "{\"code\": \"\"}", "{\"code\": \"ÅÅÅÅÅÅÅÅ\"}", "{\"code\": \"' or 1=1\"}"})
  void aCodeThatCannotExistIsNotFound(String body) throws Exception {
    as("parent", "POST", "/api/classrooms/find", body).andExpect(status().isNotFound());
  }

  @Test
  void aTeacherRenamesAClassroomAndCannotHaveTooMany() throws Exception {
    String room = create("Class 1");
    as("teacher", "PUT", "/api/classrooms/" + idOf(room), "{\"name\": \" Class 2 \"}")
        .andExpect(status().isNoContent());
    as("teacher", "GET", "/api/classrooms", null)
        .andExpect(jsonPath("$[*].name", contains("Class 2")));
    for (String name : new String[] {"", "  ", "two\\nlines", "x".repeat(41)}) {
      String body = "{\"name\": \"" + name + "\"}";
      as("teacher", "POST", "/api/classrooms", body).andExpect(status().isBadRequest());
      as("teacher", "PUT", "/api/classrooms/" + idOf(room), body)
          .andExpect(status().isBadRequest());
    }

    for (int i = 1; i < ClassroomService.MAX_CLASSROOMS; i++) create("Class");
    as("teacher", "POST", "/api/classrooms", "{\"name\": \"One more\"}")
        .andExpect(status().isConflict());
  }

  @Test
  void theDataOfAnAccountHasItsClassrooms() throws Exception {
    String room = create("Class 1");
    ask("parent", sunny, codeOf(room));

    as("parent", "GET", "/api/account/data", null)
        .andExpect(jsonPath("$.children[0].classroom.name").value("Class 1"))
        .andExpect(jsonPath("$.children[0].classroom.teacher").value("teacher"))
        .andExpect(jsonPath("$.children[0].classroom.accepted").value(false))
        .andExpect(jsonPath("$.classrooms", hasSize(0)));
    String teacher =
        bodyOf(
            as("teacher", "GET", "/api/account/data", null)
                .andExpect(jsonPath("$.classrooms[0].name").value("Class 1"))
                .andExpect(jsonPath("$.classrooms[0].code").value(codeOf(room)))
                .andExpect(jsonPath("$.classrooms[0].createdAt").isNotEmpty())
                .andExpect(jsonPath("$.classrooms[0].pupils").value(1)));
    // The child belongs to somebody else.
    assertThat(teacher).doesNotContain("Sunny");
  }

  @Test
  void deletingAnAccountRemovesItsClassroomsAndPupilsButNoOtherChildren() throws Exception {
    ask("parent", sunny, codeOf(create("Class 1")));
    jdbc.update("delete from account where username = 'teacher'");
    assertThat(count("classroom") + count("pupil")).isZero();
    assertThat(count("child")).isOne();
  }

  private int count(String table) {
    return jdbc.queryForObject("select count(*) from " + table, Integer.class);
  }

  private long child(String parent, String nickname, String animal) {
    jdbc.update(
        "insert into child (account_id, nickname, animal)"
            + " select id, ?, ? from account where username = ?",
        nickname,
        animal,
        parent);
    return jdbc.queryForObject("select max(id) from child", Long.class);
  }

  private String create(String name) throws Exception {
    return bodyOf(
        as("teacher", "POST", "/api/classrooms", "{\"name\": \"" + name + "\"}")
            .andExpect(status().isCreated()));
  }

  private ResultActions ask(String parent, long child, String code) throws Exception {
    return as(parent, "PUT", "/api/children/" + child + "/classroom", code(code));
  }

  private static String pupil(String room, long child) {
    return "/api/classrooms/" + idOf(room) + "/pupils/" + child;
  }

  private static String code(String code) {
    return "{\"code\": \"" + code + "\"}";
  }

  private static int idOf(String room) {
    return JsonPath.read(room, "$.id");
  }

  private static String codeOf(String room) {
    return JsonPath.read(room, "$.code");
  }

  private static String bodyOf(ResultActions actions) throws Exception {
    return actions.andReturn().getResponse().getContentAsString();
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
}
