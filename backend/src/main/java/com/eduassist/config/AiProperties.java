package com.eduassist.config;

import com.fasterxml.jackson.annotation.JsonIgnore;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.StringUtils;

@ConfigurationProperties("app.ai")
public record AiProperties(boolean enabled, String model, @JsonIgnore String apiKey) {
    public AiProperties {
        if (enabled && !StringUtils.hasText(apiKey)) {
            throw new IllegalArgumentException("OPENAI_API_KEY est requise lorsque AI_ENABLED=true.");
        }
        if (enabled && !StringUtils.hasText(model)) {
            throw new IllegalArgumentException("OPENAI_MODEL est requis lorsque AI_ENABLED=true.");
        }
    }

    @Override
    public String toString() {
        return "AiProperties[enabled=" + enabled + "]";
    }
}
