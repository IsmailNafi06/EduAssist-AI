package com.eduassist;

import com.eduassist.config.AiProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties(AiProperties.class)
public class EduAssistApplication {
    public static void main(String[] args) {
        SpringApplication.run(EduAssistApplication.class, args);
    }
}
