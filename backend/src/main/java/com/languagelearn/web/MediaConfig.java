package com.languagelearn.web;

import com.languagelearn.content.ContentProperties;
import java.nio.file.Path;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/** Serves pictures, but not the rest of the content folder. */
@Configuration
public class MediaConfig implements WebMvcConfigurer {
  private final ContentProperties properties;

  public MediaConfig(ContentProperties properties) {
    this.properties = properties;
  }

  @Override
  public void addResourceHandlers(ResourceHandlerRegistry registry) {
    Path pictures = properties.dir().resolve("pictures").toAbsolutePath().normalize();
    registry
        .addResourceHandler("/media/pictures/**")
        .addResourceLocations("file:" + pictures + "/")
        // Ask every time whether the file changed, so a corrected picture is seen at once.
        .setCacheControl(CacheControl.noCache());
  }
}
