package com.eduassist.service;

import org.springframework.ai.openai.api.ResponseFormat;

public enum AiFormat {
    CHAT(null),
    SUMMARY("""
            {
              "type":"object","additionalProperties":false,
              "properties":{
                "overview":{"type":"string"},"concepts":{"type":"string"},
                "definitions":{"type":"string"},"explanations":{"type":"string"},
                "examples":{"type":"string"},"exam":{"type":"string"}
              },
              "required":["overview","concepts","definitions","explanations","examples","exam"]
            }
            """),
    QUIZ("""
            {
              "type":"object","additionalProperties":false,
              "properties":{
                "title":{"type":"string"},
                "questions":{"type":"array","items":{
                  "type":"object","additionalProperties":false,
                  "properties":{
                    "statement":{"type":"string"},
                    "options":{"type":"array","items":{"type":"string"}},
                    "correctAnswerIndex":{"type":"integer","enum":[0,1,2,3]},
                    "explanation":{"type":"string"}
                  },
                  "required":["statement","options","correctAnswerIndex","explanation"]
                }}
              },
              "required":["title","questions"]
            }
            """);

    private final String schema;

    AiFormat(String schema) {
        this.schema = schema;
    }

    ResponseFormat responseFormat() {
        return new ResponseFormat(schema == null ? ResponseFormat.Type.JSON_OBJECT
                : ResponseFormat.Type.JSON_SCHEMA, schema);
    }
}
