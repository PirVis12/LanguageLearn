package com.languagelearn.child;

import java.security.Principal;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The children of the account that is logged in. */
@RestController
@RequestMapping("/api/children")
public class ChildController {
  private final ChildService service;

  public ChildController(ChildService service) {
    this.service = service;
  }

  @GetMapping
  public List<Child> children(Principal account) {
    return service.findAll(account.getName());
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public Child add(Principal account, @RequestBody ChildRequest request) {
    return service.add(account.getName(), request);
  }

  @PutMapping("/{id}")
  public Child change(Principal account, @PathVariable long id, @RequestBody ChildRequest request) {
    return service.change(account.getName(), id, request);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void remove(Principal account, @PathVariable long id) {
    service.remove(account.getName(), id);
  }

  @GetMapping("/{id}/results")
  public List<LessonResult> results(Principal account, @PathVariable long id) {
    return service.findResults(account.getName(), id);
  }

  @PostMapping("/{id}/results")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void addResults(
      Principal account, @PathVariable long id, @RequestBody List<LessonResult> results) {
    service.addResults(account.getName(), id, results);
  }

  @DeleteMapping("/{id}/results")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void removeResults(Principal account, @PathVariable long id) {
    service.removeResults(account.getName(), id);
  }
}
