package com.eduassist.config;

import com.fasterxml.jackson.annotation.JsonIgnore;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.StringUtils;

@ConfigurationProperties("app.ai")
public record AiProperties(boolean enabled, String model, @JsonIgnore String apiKey) {
    public AiProperties {
        model = StringUtils.hasText(model) ? model.strip() : "gpt-4o-mini";
    }

    public boolean available() {
        return enabled && StringUtils.hasText(apiKey);
    }

    @Override
    public String toString() {
        return "AiProperties[enabled=" + enabled + "]";
    }
}
