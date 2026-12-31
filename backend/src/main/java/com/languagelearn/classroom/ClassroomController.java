package com.languagelearn.classroom;

import com.languagelearn.child.AccountId;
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

/** The classrooms of a teacher, which is any account that has made one. */
@RestController
@RequestMapping("/api/classrooms")
public class ClassroomController {
  private final ClassroomService service;

  public ClassroomController(ClassroomService service) {
    this.service = service;
  }

  @GetMapping
  public List<Classroom> classrooms(@AccountId long teacher) {
    return service.findAll(teacher);
  }

  @PostMapping
  @ResponseStatus(HttpStatus.CREATED)
  public Classroom add(@AccountId long teacher, @RequestBody ClassroomRequest request) {
    return service.add(teacher, request);
  }

  @PutMapping("/{classroom}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void rename(
      @AccountId long teacher,
      @PathVariable long classroom,
      @RequestBody ClassroomRequest request) {
    service.rename(teacher, classroom, request);
  }

  @DeleteMapping("/{classroom}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void remove(@AccountId long teacher, @PathVariable long classroom) {
    service.remove(teacher, classroom);
  }

  @PostMapping("/{classroom}/code")
  public CodeRequest changeCode(@AccountId long teacher, @PathVariable long classroom) {
    return service.changeCode(teacher, classroom);
  }

  @GetMapping("/{classroom}/results")
  public List<PupilResult> results(@AccountId long teacher, @PathVariable long classroom) {
    return service.findResults(teacher, classroom);
  }

  @PutMapping("/{classroom}/pupils/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void accept(@AccountId long teacher, @PathVariable long classroom, @PathVariable long id) {
    service.accept(teacher, classroom, id);
  }

  @DeleteMapping("/{classroom}/pupils/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public void removePupil(
      @AccountId long teacher, @PathVariable long classroom, @PathVariable long id) {
    service.removePupil(teacher, classroom, id);
  }

  /** For a parent. Not GET, because the code would then be in the address and in logs. */
  @PostMapping("/find")
  public Invitation find(@AccountId long parent, @RequestBody CodeRequest request) {
    return service.find(parent, request);
  }
}
