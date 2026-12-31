package com.languagelearn.classroom;

import com.languagelearn.child.AccountId;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Which classrooms the children of the account are in. Only the parent can let a child join. */
@RestController
@RequestMapping("/api/children")
public class MembershipController {
  private final ClassroomService service;

  public MembershipController(ClassroomService service) {
    this.service = service;
  }

  @GetMapping("/classrooms")
  public List<Membership> memberships(@AccountId long parent) {
    return service.findMemberships(parent);
  }

  @PutMapping("/{id}/classroom")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void ask(@AccountId long parent, @PathVariable long id, @RequestBody CodeRequest request) {
    service.ask(parent, id, request);
  }

  @DeleteMapping("/{id}/classroom")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void leave(@AccountId long parent, @PathVariable long id) {
    service.leave(parent, id);
  }
}
