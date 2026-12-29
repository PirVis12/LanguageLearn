package com.languagelearn.web;

import com.languagelearn.content.ContentProperties;
import java.nio.file.Path;
import java.util.List;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Serves pictures and sound, but not the rest of the content folder. */
@Configuration
public class MediaConfig implements WebMvcConfigurer {
  private final ContentProperties properties;

  public MediaConfig(ContentProperties properties) {
    this.properties = properties;
  }

  @Override
  public void addResourceHandlers(ResourceHandlerRegistry registry) {
    var folders =
        properties.showUnapproved()
            ? List.of("pictures", "audio", "audio-placeholder")
            : List.of("pictures", "audio");
    for (String folder : folders) {
      Path path = properties.dir().resolve(folder).toAbsolutePath().normalize();
      registry
          .addResourceHandler("/media/" + folder + "/**")
          .addResourceLocations("file:" + path + "/")
          // Ask every time whether the file changed, so a corrected recording is heard at once.
          .setCacheControl(CacheControl.noCache());
    }
  }
}
