package com.eduassist.config;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.core.env.SystemEnvironmentPropertySource;

class AiPropertiesTest {
    @TestConfiguration(proxyBeanMethods = false)
    @EnableConfigurationProperties(AiProperties.class)
    static class Config {}

    private ApplicationContextRunner withEnvironment(Map<String, Object> variables) {
        return new ApplicationContextRunner()
                .withInitializer(context -> {
                    String source = StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME;
                    context.getEnvironment().getPropertySources().replace(source,
                            new SystemEnvironmentPropertySource(source, variables));
                })
                .withInitializer(new ConfigDataApplicationContextInitializer())
                .withUserConfiguration(Config.class);
    }

    @Test
    void disabledByDefaultEvenWithAKey() {
        withEnvironment(Map.of()).run(context -> {
            var config = context.getBean(AiProperties.class);
            assertThat(config.enabled()).isFalse();
            assertThat(config.apiKey()).isEmpty();
        });
        withEnvironment(Map.of("OPENAI_API_KEY", "test-only")).run(context ->
                assertThat(context.getBean(AiProperties.class).enabled()).isFalse());
    }

    @Test
    void bindsAllVariablesWithoutExposingTheKey() {
        withEnvironment(Map.of("AI_ENABLED", "true", "OPENAI_MODEL", "test-model",
                "OPENAI_API_KEY", "test-only")).run(context -> {
            var config = context.getBean(AiProperties.class);
            assertThat(config.enabled()).isTrue();
            assertThat(config.model()).isEqualTo("test-model");
            assertThat(config.apiKey()).isEqualTo("test-only");
            assertThat(config.toString()).doesNotContain("test-only");
            assertThat(new ObjectMapper().writeValueAsString(config)).doesNotContain("apiKey", "test-only");
        });
    }

    @Test
    void startsWithoutKeyAndUsesDefaultModel() {
        withEnvironment(Map.of("AI_ENABLED", "true", "OPENAI_MODEL", "test-model"))
                .run(context -> assertThat(context.getBean(AiProperties.class).available()).isFalse());
        withEnvironment(Map.of("AI_ENABLED", "true", "OPENAI_API_KEY", "test-only"))
                .run(context -> {
                    var config = context.getBean(AiProperties.class);
                    assertThat(config.model()).isEqualTo("gpt-4o-mini");
                    assertThat(config.available()).isTrue();
                });
    }
}
