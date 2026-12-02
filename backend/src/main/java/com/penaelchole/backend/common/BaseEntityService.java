package com.penaelchole.backend.common;

import java.util.List;

import tools.jackson.databind.JsonNode;

public interface BaseEntityService<T, R> {

    public List<R> list(ListQuery query);

    public R get(String id);

    public R insert(T request);

    public List<R> bulkInsert(List<T> request);

    public R update(String id, JsonNode changes);

    public void delete(String id);

    public void bulkDelete(List<String> ids);

}
