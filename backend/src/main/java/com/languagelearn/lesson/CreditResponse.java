package com.languagelearn.lesson;

/** Who made a photo. {@code licenceUrl} is null when the licence does not ask for a link. */
public record CreditResponse(
    String wordId,
    TextResponse meaning,
    String pictureUrl,
    String source,
    String author,
    String licence,
    String licenceUrl,
    boolean cropped) {
  private static final String CC_BY = "CC BY ";

  static CreditResponse from(Word word) {
    Picture picture = word.getPicture();
    return new CreditResponse(
        word.getId(),
        new TextResponse(word.getMeaningNb(), word.getMeaningEn()),
        "/media/pictures/" + picture.file(),
        picture.source(),
        picture.author(),
        picture.licence(),
        licenceUrl(picture.licence()),
        picture.cropped());
  }

  private static String licenceUrl(String licence) {
    return licence.startsWith(CC_BY)
        ? "https://creativecommons.org/licenses/by/" + licence.substring(CC_BY.length()) + "/"
        : null;
  }
}
